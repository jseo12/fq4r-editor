use serde_json::{json, Value};
use std::{
    collections::HashMap,
    fs::{self, File},
    io::{self, Read, Write},
    path::{Path, PathBuf},
};
use tempfile::NamedTempFile;
use uuid::Uuid;

const SIZE: usize = 32768;

fn validate(data: &[u8]) -> io::Result<()> {
    if data.len() != SIZE || !(data.starts_with(b"win4") || data.starts_with(b"Win4")) {
        return Err(io::Error::other(
            "FQ4R 세이브 파일 형식이 아닙니다. 파일 크기와 signature를 확인해주세요.",
        ));
    }
    Ok(())
}

pub fn read(path: &Path) -> io::Result<Vec<u8>> {
    let mut f = File::open(path)?;
    let meta = f.metadata()?;
    if !meta.is_file() || meta.len() != SIZE as u64 {
        return Err(io::Error::other(
            "FQ4R 세이브 파일 형식이 아닙니다. 파일 크기는 32,768바이트여야 합니다.",
        ));
    }
    let mut data = vec![0; SIZE];
    f.read_exact(&mut data)?;
    if f.metadata()?.len() != SIZE as u64 {
        return Err(io::Error::other(
            "읽는 동안 파일 크기가 변경되었습니다. 다시 선택해주세요.",
        ));
    }
    validate(&data)?;
    Ok(data)
}

fn stage(path: &Path, data: &[u8]) -> io::Result<NamedTempFile> {
    let mut tmp = NamedTempFile::new_in(
        path.parent()
            .ok_or_else(|| io::Error::other("Invalid path"))?,
    )?;
    tmp.write_all(data)?;
    tmp.as_file().sync_all()?;
    Ok(tmp)
}

fn replace(path: &Path, data: &[u8], original: &[u8]) -> io::Result<PathBuf> {
    let backup = if path
        .extension()
        .is_some_and(|ext| ext.eq_ignore_ascii_case("dat"))
    {
        path.with_extension("bak")
    } else {
        path.with_added_extension("bak")
    };
    let output = stage(path, data)?;
    let copy = stage(&backup, original)?;
    if read(path)? != original {
        return Err(io::Error::other(
            "저장하는 동안 원본 파일이 변경되었습니다. 다시 확인해주세요.",
        ));
    }
    copy.persist(&backup)?;
    output.persist(path)?;
    Ok(backup)
}

#[derive(Default)]
pub struct Files {
    paths: HashMap<String, PathBuf>,
    pub watch: Option<(String, Vec<u8>)>,
    pub dropped: Option<(String, Vec<PathBuf>)>,
}

impl Files {
    pub fn path(&self, id: &str) -> io::Result<PathBuf> {
        self.paths.get(id).cloned().ok_or_else(|| {
            io::Error::other("선택한 세이브를 찾을 수 없습니다. 폴더를 다시 열어주세요.")
        })
    }

    fn issue(&mut self, path: &Path) -> String {
        let id = Uuid::new_v4().to_string();
        self.paths.insert(id.clone(), path.to_owned());
        id
    }

    pub fn load(&self, id: &str) -> io::Result<Value> {
        let path = self.path(id)?;
        Ok(
            json!({"name":path.file_name().unwrap().to_string_lossy(),"saveId":id,"data":read(&path)?}),
        )
    }

    pub fn open(&mut self, path: &Path, settings: &Path) -> io::Result<Value> {
        if !path.is_dir() {
            let data = read(path)?;
            self.paths.clear();
            return Ok(
                json!({"kind":"file","name":path.file_name().unwrap().to_string_lossy(),"saveId":self.issue(path),"data":data}),
            );
        }
        let mut paths = Vec::new();
        for entry in fs::read_dir(path)? {
            let entry = entry?;
            let name = entry.file_name().to_string_lossy().to_ascii_lowercase();
            if name.len() == 10
                && name.starts_with("save")
                && name.ends_with(".dat")
                && name.as_bytes()[4..6].iter().all(u8::is_ascii_digit)
                && entry.file_type()?.is_file()
            {
                paths.push(entry.path());
            }
        }
        paths.sort_by_key(|p| p.to_string_lossy().to_ascii_lowercase());
        let bytes = serde_json::to_vec(&json!({"gameFolder":path}))?;
        if fs::read(settings).ok().as_ref() != Some(&bytes) {
            fs::create_dir_all(settings.parent().unwrap())?;
            stage(settings, &bytes)?.persist(settings)?;
        }
        self.paths.clear();
        let mut entries = Vec::new();
        let mut errors = Vec::new();
        for file in paths {
            let name = file.file_name().unwrap().to_string_lossy();
            match read(&file) {
                Ok(data) => entries.push(json!({"id":self.issue(&file),"name":name,"data":data})),
                Err(e) => errors.push(format!("{name}: {e}")),
            }
        }
        Ok(json!({"kind":"folder","folder":path,"entries":entries,"errors":errors}))
    }

    pub fn save(&mut self, id: &str, target: Option<PathBuf>, data: &[u8]) -> io::Result<Value> {
        validate(data)?;
        let source = self.path(id)?;
        if let Some(path) = target {
            let same = path == source
                || (cfg!(windows)
                    && path
                        .to_string_lossy()
                        .eq_ignore_ascii_case(&source.to_string_lossy()));
            if !same {
                stage(&path, data)?.persist(&path)?;
                return Ok(
                    json!({"saveId":self.issue(&path),"name":path.file_name().unwrap().to_string_lossy()}),
                );
            }
        }
        let original = read(&source)?;
        let backup = replace(&source, data, &original)?;
        if let Some((watch, baseline)) = &mut self.watch {
            if watch == id {
                *baseline = data.to_vec();
            }
        }
        Ok(
            json!({"saveId":id,"name":source.file_name().unwrap().to_string_lossy(),"backupName":backup.file_name().unwrap().to_string_lossy()}),
        )
    }

    pub fn changed(&mut self) -> Option<String> {
        let (id, old) = self.watch.as_mut()?;
        let current = read(self.paths.get(id)?).ok()?;
        if *old == current {
            return None;
        }
        *old = current;
        Some(id.clone())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn data(value: u8) -> Vec<u8> {
        let mut bytes = vec![value; SIZE];
        bytes[..4].copy_from_slice(b"Win4");
        bytes
    }

    #[test]
    fn scan_and_load_only_valid_slots() {
        let dir = tempfile::tempdir().unwrap();
        let settings = dir.path().join("settings.json");
        let path = dir.path().join("SAVE01.DAT");
        fs::write(&path, data(1)).unwrap();
        fs::write(dir.path().join("save00.dat"), [1; 3]).unwrap();
        fs::write(dir.path().join("save02.dat"), vec![0; SIZE]).unwrap();
        fs::write(dir.path().join("other.dat"), data(2)).unwrap();
        let mut files = Files::default();
        let result = files.open(dir.path(), &settings).unwrap();
        assert_eq!(result["entries"].as_array().unwrap().len(), 1);
        assert_eq!(result["errors"].as_array().unwrap().len(), 2);
        assert_eq!(
            serde_json::from_slice::<Value>(&fs::read(settings).unwrap()).unwrap()["gameFolder"],
            json!(dir.path())
        );
        let id = result["entries"][0]["id"].as_str().unwrap();
        fs::write(path, data(3)).unwrap();
        assert_eq!(files.load(id).unwrap()["data"][7], 3);
        assert!(files.load("other.dat").is_err());
    }

    #[test]
    fn backup_watch_and_save_as() {
        let dir = tempfile::tempdir().unwrap();
        let path = dir.path().join("세이브.dat");
        fs::write(&path, data(1)).unwrap();
        let mut files = Files::default();
        let id = files.issue(&path);
        files.watch = Some((id.clone(), data(1)));
        files.save(&id, None, &data(2)).unwrap();
        assert_eq!(read(&path.with_extension("bak")).unwrap(), data(1));
        assert_eq!(read(&path).unwrap(), data(2));
        assert!(files.changed().is_none());
        fs::write(&path, data(3)).unwrap();
        assert_eq!(files.changed(), Some(id.clone()));
        assert!(files.changed().is_none());
        let copy = dir.path().join("copy.dat");
        let saved = files.save(&id, Some(copy.clone()), &data(4)).unwrap();
        assert_ne!(saved["saveId"], id);
        assert_eq!(read(&copy).unwrap(), data(4));
        assert_eq!(read(&path).unwrap(), data(3));
        files.save(&id, Some(path.clone()), &data(5)).unwrap();
        assert_eq!(read(&path.with_extension("bak")).unwrap(), data(3));
        assert_eq!(read(&path).unwrap(), data(5));
    }

    #[test]
    fn conflict_and_invalid_writes_preserve_original() {
        let dir = tempfile::tempdir().unwrap();
        let path = dir.path().join("save00.dat");
        fs::write(&path, data(2)).unwrap();
        assert!(replace(&path, &data(4), &data(1)).is_err());
        let mut files = Files::default();
        let id = files.issue(&path);
        assert!(files.save(&id, None, &[1; 3]).is_err());
        assert!(files.save("unknown", None, &data(1)).is_err());
        assert_eq!(read(&path).unwrap(), data(2));
        assert_eq!(fs::read_dir(dir.path()).unwrap().count(), 1);
    }
}
