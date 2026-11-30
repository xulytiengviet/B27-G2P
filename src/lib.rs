//! Direct, case-insensitive lookup of one CVNSS4.0 syllable.
static PHONES: &[(&str, &str)] = include!("phones.rs");

pub fn phoneme(code: &str) -> Option<&'static str> {
    if code.len() > 6 || !code.bytes().all(|b| b.is_ascii_alphabetic()) {
        return None;
    }
    let key = code.to_ascii_lowercase();
    let index = PHONES.binary_search_by_key(&key.as_str(), |row| row.0).ok()?;
    Some(PHONES[index].1)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn conforms() {
        for line in include_str!("../data/phones.tsv").lines() {
            let (key, phone) = line.split_once('\t').unwrap();
            assert_eq!(phoneme(&key.to_ascii_uppercase()), Some(phone));
        }
        for bad in ["", "mộ", "toiy!", "unknown", "ſes"] {
            assert_eq!(phoneme(bad), None);
        }
    }
}

pub mod portable;
pub use portable::Portable;
