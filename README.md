# في الحِلّة دي  |  Hilla Animation Studio

تجربة إنتاج خاصة لفيديوهات كوميدية سودانية عمودية. افتح `MUSE_START.txt` لو داير تختبر نفس المشروع في Muse. النسخة دي فيها الشخصيات والحِلّة والإضاءة والخط العربي ومشروعين قابلين للتعديل.

| الحلقة | الزمن | اللقطات | الصوت |
| --- | --- | --- | --- |
| وقّع صاحبك | ١٦٫٥ ثانية | ١٦ | مونتاج جديد من تسجيلات سابقة ومؤثرات |
| مقاسي ياخ! | ٣٫٦ ثانية | ٣ | تجربة صامتة، ونص التسجيل معاها |

## تشغيل «وقّع صاحبك»

من داخل المجلد الرئيسي شغّل الأوامر بالترتيب. الأوّل بفحص التوقيت، التاني بطلع عينات صور، والأخير برندر الفيلم.

```sh
node skills/hilla-roblox/scripts/check.mjs episodes/drop
node run.mjs --draft --samples
node run.mjs
```

الناتج في `episodes/drop/Hilla_720.mp4` والترجمة في `episodes/drop/Hilla.srt`. لو الرندر وقف، شغّل نفس الأمر تاني. عشان تجرّب ضغطة الزرار والسقطة بس استخدم `node run.mjs --range 351 433`. وللتصدير بدقة ١٠٨٠ استخدم `node run.mjs --hd`.

## حلقة جديدة

اقرأ [دليل الإخراج](skills/hilla-roblox/SKILL.md) و[دليل التحريك](skills/hilla-roblox/references/stage.md). ابدأ بمجلد جديد عشان تضمن إنك حافظ النسخة الأصلية.

```sh
node skills/hilla-roblox/scripts/new.mjs episodes/my-film
```

اكتب القصة وحركة الشخصيات في `story.js` واضبط الكاميرات والإضاءة والترجمة وملف الصوت في `episode.json`. كل ثانية ٣٠ فريم. لو عندك تسجيل، جهّز المكس بصيغة WAV ستيريو 48 kHz بطول الحلقة. استخدم صوت المتكلم المنفصل لتحريك فمه. الراوي من خارج الكادر ما بحرك شفايف الشخصيات.

```sh
node skills/hilla-roblox/scripts/check.mjs episodes/my-film
node skills/hilla-roblox/scripts/render.mjs episodes/my-film --draft --samples
node skills/hilla-roblox/scripts/render.mjs episodes/my-film
```

## Runtime

Use Node 18+, Chromium, Chrome or Edge with WebGL 2, FFmpeg with libass, libx264 and AAC, and ffprobe. The renderer uses a loopback server and stores PNGs under the episode's `_render` folder. Allow local browser execution and enough space for the frames. The font, Three.js and add-ons are bundled. No provider keys are required.

Set CHROME to the browser executable if discovery fails. Try `--software` for software WebGL. On an isolated Linux render worker without a working browser, a tested optional fallback is below. Use the sandboxed browser by default. Only set HILLA_CONTAINER=1 for trusted local code in a disposable, isolated worker without browser sandbox support.

```sh
npm install --no-save --package-lock=false @sparticuz/chromium@143.0.4
export CHROME="$(node -e "require('@sparticuz/chromium').executablePath().then(p=>console.log(p))")"
node run.mjs --draft --samples --software
```

The hat rehearsal is independent of the main story. To check the rig with different staging, run `node skills/hilla-roblox/scripts/render.mjs episodes/hat --draft`.

## Scope and credits

Keep this repository private. The studio adapts the creator's Badr Khalaa production files, with new direction, animation, timing, captioning and render checks. Both episodes use original story setups. The drop mix reuses private voice and sound excerpts from earlier projects. Replace or clear these recordings before distributing a customer edition. No Badr film, guest model, credentials or production archives are included. Preserve the [upstream license notices](skills/hilla-roblox/assets/runtime/licenses) for the animation kit, Three.js and Noto Kufi Arabic. This is an independent offline Three.js project. No Roblox Studio account is required.
