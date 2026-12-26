# Cold Boot — digital forensics lab (TryHackMe)

TryHackMe room, completed December 2026. This is a hands-on training simulation,
not real casework.

## Scenario
Case file CB-0047. A PC was seized from a breach scene. The suspect had pulled
the machine apart to slow the investigation, and some of the parts laid out on
the bench were planted decoys. The machine takes exactly seven genuine
components. The task: read each component's evidence tag, work out which seven
actually belong, rebuild the machine, boot it, and recover the evidence file.

## What I did
- Inspected every component's evidence tag to identify what it was and whether
  it was genuine or a plant.
- Picked the seven parts a PC needs to power on and boot — motherboard, CPU, CPU
  cooler, RAM, storage (SSD), power supply and graphics card — and left out the
  decoys.
- Reassembled the machine and powered it on. The boot screen confirmed each
  stage: power on, firmware start, startup check, OS located on the SSD, and the
  OS loading into RAM, then the desktop.
- Opened the recovered forensic report on the desktop and confirmed the
  evidence flag. (Flag withheld — I don't publish room answers.)

## Findings
The recovered report (Unit CB-0047) showed the suspect had confirmed remote
access to the internal network through a compromised VPN. A cold-boot image was
recovered and the evidence was extracted from memory.

## Concepts it reinforced
- A cold-boot attack relies on data — including encryption keys — lingering in
  RAM for a short time after power-off. That is why memory is valuable evidence,
  and why the machine had to be rebuilt and booted to recover it.
- The remote-access finding (compromised VPN) maps to MITRE ATT&CK T1133,
  External Remote Services.

## What I learned
Hardware is part of forensics: you can't pull evidence from memory if you can't
get the machine to boot, and separating genuine evidence from planted decoys is
the real skill the room is testing. Next time I'd note down each
keep-or-discard decision as I make it.
