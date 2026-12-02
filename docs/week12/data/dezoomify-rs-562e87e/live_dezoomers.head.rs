fn run_live_dezoomer(name: &str, url: &str, extra_args: &[&str]) {
    if std::env::var_os("DEZOOMIFY_LIVE_TESTS").is_none() {
        return;
    }

    let temp_dir = tempfile::tempdir().unwrap();
    let output = temp_dir.path().join(format!("{name}.png"));
    let mut command = std::process::Command::new(env!("CARGO_BIN_EXE_dezoomify-rs"));
    command.args([url, output.to_str().unwrap(), "--max-width", "1200"]);
    let result = command
        .args([
            "--retries",
