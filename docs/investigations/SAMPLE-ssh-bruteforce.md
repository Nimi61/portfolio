> **SAMPLE — fictional data, written to show the format.**
> This did not happen to a real system. Replace it with a real investigation
> you have done (a LetsDefend/TryHackMe alert or a home-lab exercise), then
> delete this note.

# Investigation: SSH brute force against a lab server

- Date: 2026-11-14
- Source: home lab (Wazuh on an Ubuntu server I run for practice)
- Severity: medium
- Verdict: true positive — automated brute force, no successful login

## Alert
Wazuh rule 5712 fired: "sshd: Multiple authentication failures." 74 failed SSH
logins for the user "root" in under two minutes, all from one address.

## Context
The server is a practice box exposed on port 22. Root login over SSH should
never succeed here (PermitRootLogin is off), and logins normally come only from
my own home IP. The source address, 203.0.113.42, is not one I recognise.

## What I checked
- Pulled the raw auth log lines in Wazuh and confirmed every attempt was
  "Failed password for root" — no "Accepted password" anywhere in the window.
- Counted attempts per user: root (61), admin (8), test (5). Classic wordlist.
- Looked up 203.0.113.42 on AbuseIPDB and VirusTotal: reported many times for
  SSH brute force, low reputation.
- Searched the SIEM for any success or any other activity from that IP in the
  last 24 hours: none.
- Checked the User-Agent / client string: a generic libssh client, not a normal
  OpenSSH client.

## Findings
A single external host ran an automated password-guessing attack against SSH,
focused on common usernames. It never succeeded. No session was opened, no
command ran, nothing else touched the host.

## MITRE ATT&CK
- T1110.001 — Brute Force: Password Guessing
- T1021.004 — Remote Services: SSH (attempted)

## Verdict and actions
True positive, but unsuccessful. Actions I took on the lab box:
- Blocked 203.0.113.42 at the firewall.
- Confirmed password auth is off and only key-based login is allowed.
- Added fail2ban to auto-ban repeat offenders.
Recommendation for a real environment: move SSH off the public internet or
behind a VPN, and alert on a failure spike from a single source.

## What I learned
Counting failures per username quickly separates a real intrusion from noise:
many users tried, none succeeded, one source = automated scan, not a breach.
Next time I would check for a success *first*, since that is the only line that
turns this from noise into an incident.
