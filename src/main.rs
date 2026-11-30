fn main() {
    let mut phones = Vec::new();
    for code in std::env::args().skip(1) {
        match b27_g2p::phoneme(&code) {
            Some(phone) => phones.push(phone),
            None => {
                eprintln!("Unknown CVNSS4.0 syllable: {code}");
                std::process::exit(2);
            }
        }
    }
    println!("{}", phones.join(" "));
}
