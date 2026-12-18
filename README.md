# في الحِلّة دي  |  Hilla Animation Studio

مشروع خاص لإنتاج فيديوهات كوميدية سودانية عمودية. هنا [دليل السكل](skills/hilla-roblox/SKILL.md) و[قواعد الحركة والإضاءة](skills/hilla-roblox/references/stage.md) و[قياسات بدر خلعة](skills/hilla-roblox/references/badr-metrics.json) وخطط الحلقتين. 

**التشغيل الكامل يحتاج الأرشيف.** محرك الرسم وملفات التحريك والصوت والخط موجودة في النسخة الكاملة المحفوظة في حساب صاحب المشروع. الملفات المتوفرة هنا لوحدها ما بتكفي للرندر.

## ملفات صاحب المشروع

- [Hilla-Muse.zip](https://chatgpt.com/api/library/files/libfile_3d19fb1a1e0881919d29a7804cffdc8f/download) للمشروع الكامل بالصوت
- [Hilla-Animation-Studio.bundle](https://chatgpt.com/api/library/files/libfile_3ebb62010bac8191a7f2b80987026d8e/download) لنسخة Git الكاملة
- [Hilla-Drop.mp4](https://chatgpt.com/api/library/files/libfile_24e2f4275a588191ad690487690edbab/download) للرندر المحلي
- [Hilla-Comparison.jpg](https://chatgpt.com/api/library/files/libfile_deeb8f3ebae88191b824cd2490ab27b8/download) للمقارنة مع بدر خلعة

الروابط دي بتحتاج تسجيل الدخول بحساب ChatGPT البملك الملفات.

| الحلقة | المدة | اللقطات | الملفات |
| --- | --- | --- | --- |
| وقّع صاحبك | ١٦٫٥ ثانية | ١٦ | [التوقيت](episodes/drop/episode.json) و[الترجمة](episodes/drop/Hilla.srt) |
| مقاسي ياخ! | ٣٫٦ ثانية | ٣ | [التوقيت](episodes/hat/episode.json) و[نص التسجيل](episodes/hat/recording.md) |

## تجربة Muse

ارفع الأرشيف الكامل واطلب من Muse تنفيذ [التجربتين](MUSE_START.txt). الأولى تختبر نفس الحلقة. التانية تختبر إخراج حلقة جديدة عن الشمسيّة. النتيجة المنشورة في الروابط أعلاه رندر محلي.

## التشغيل المحلي

فك ضغط `Hilla-Muse.zip` هنا بحيث يظهر مجلد `Hilla`. استخدم Node 18 أو أحدث وChrome أو Chromium مع WebGL 2، وFFmpeg وffprobe مع libass وlibx264 وAAC.

```sh
node run.mjs --draft --samples
node run.mjs
```

لاستعادة مستودع مستقل من النسخة الاحتياطية، شغّل الأوامر دي من مجلد الملف.

```sh
git clone Hilla-Animation-Studio.bundle Hilla
git -C Hilla rev-parse 'HEAD^{tree}'
```

بصمة شجرة الملفات الكاملة المتوقعة هي `18b4233a5430e786b53e7341f09217538a659305`.

المشروع بيستخدم تسجيلات من أعمال سابقة. احتفظ بنسختك الخاصة وراجع حقوق الصوت قبل توزيع نسخة للبيع. [تراخيص المكوّنات](skills/hilla-roblox/assets/runtime/licenses).
