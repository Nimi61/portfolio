# Portfolio

Everything on the site comes from [`content.yaml`](content.yaml).

## Where to change things

| I want to | Do this |
| --- | --- |
| Add a skill | In `content.yaml`, find `skills:` and type it inside the square brackets, after a comma |
| Add a project | Under `projects:`, copy a block and change the words |
| Add screenshots | Upload them to `files`, then list them under that project's `images:` |
| Show my own phone in the demo | Upload a screenshot to `files` and put its name in `phone_screen:` under Android QR Kali Lab |
| Add a certificate | Under `certifications:`, copy the block. Upload its badge to `files` |
| Add a job | Under `experience:`, copy a block |
| Update what I'm working on | Change the `now:` line |
| Replace my photo or CV | Upload `photo.jpg` or `cv.pdf` to `files` with exactly those names |
| Rename the 3D layers | Change `layers:` |

**Change the words:** open `content.yaml` on GitHub, tap the pencil icon, edit, then tap **Commit changes**. The live site updates in about a minute.

**Add your photo or CV:** open the `files` folder, choose **Add file > Upload files**, and upload `photo.jpg` or `cv.pdf` with exactly those names.

**If you make a mistake:** the site keeps showing the last working version. Vercel's deployment log says what to fix.

**3D models:** the big block uses `layers` in `content.yaml`. Skills, badges and project cards become 3D by themselves when you add them. Choose a card model with `picture:` (siem, phone, samples or window).

**Change colours:** edit the list at the top of `site/style.css`.

To preview on a computer: `npm install`, `npm run build`, then `npx serve public`.
