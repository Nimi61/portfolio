# Self-pentest lab

A copy of this website to attack on my own computer. It sends the same security headers as the live site.

**Scope:** `http://127.0.0.1:8080` only. The live site runs on shared hosting and is not a target for scanning.

## 1. Start the copy

From the project folder:

```bash
npm install && npm run build
docker compose -f lab/compose.yaml up -d
```

## 2. Attack it without the rate limit

Comment out the two `limit_req` lines in `lab/nginx.conf`, then:

```bash
docker compose -f lab/compose.yaml restart
nmap -sV -p 8080 127.0.0.1
ffuf -u http://127.0.0.1:8080/FUZZ -w lab/words.txt -mc 200,204,301,302,401,403,500
nikto -h http://127.0.0.1:8080
```

Browse the site through Burp Suite and run an OWASP ZAP baseline scan as well.

## 3. Read the logs

```bash
docker compose -f lab/compose.yaml logs --no-log-prefix web > access.log
```

Load `access.log` into a SIEM and try the rules in `lab/detections`. Check that ordinary browsing stays quiet.

## 4. Turn the rate limit back on

Restore the two lines, restart, and run ffuf again. Most requests should now get a 429 answer.
