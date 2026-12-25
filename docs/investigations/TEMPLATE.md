# Investigation: <short title>

- Date: <YYYY-MM-DD>
- Source: <where the alert came from, e.g. a LetsDefend / TryHackMe / home-lab exercise>
- Severity: <low / medium / high>
- Verdict: <true positive / false positive / needs escalation>

## Alert
<What fired, in one or two plain sentences. Paste the rule name or alert text.>

## Context
<What system, user or asset is involved? What is normal here?>

## What I checked
<Walk through it step by step, the way you actually did it. List the tools and
the exact commands or queries where you can. For example:>
- Looked up the source IP on AbuseIPDB and VirusTotal.
- Searched the SIEM for other events from the same host in the last hour.
- Checked the process tree / parent process.

## Findings
<What the evidence showed. Be specific: timestamps, IPs, hashes, usernames.>

## MITRE ATT&CK
<Map it to technique IDs, e.g. T1110 Brute Force, T1059.001 PowerShell.>

## Verdict and actions
<Was it real? What did you do or recommend? e.g. blocked the IP, isolated the
host, raised a ticket, tuned the rule to cut false positives.>

## What I learned
<One or two honest lines. What would you check faster next time?>
