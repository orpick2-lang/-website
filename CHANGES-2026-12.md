# שדרוג דצמבר 2026: עיצוב פרימיום, SEO ונראות במנועי AI

כל התכנים, הנתיבים, כתובות ה-canonical, שאלות ה-FAQ והמדיה של האתר הקיים נשמרו.
בנייה מחדש: `python build.py` (תצוגה מקדימה, noindex), או `BY_BUILD_TARGET=production python build.py` (לאוויר, כולל sitemap).

## עיצוב (`dist/assets/site.css`: שכבת "PREMIUM LAYER" בסוף הקובץ)
- פלטה: שחור דיו `#0B0C0E`, לבן, אפור `#F3F4F6`, קווים `#E6E8EC`, ומבטא כחול-אפור `#1E3A5F`. בלי ורוד ובלי זהב.
- טיפוגרפיה: Heebo (קובץ מקומי), כותרות דקות וגדולות (משקל 200–300) עם ריווח צפוף.
- Header שקוף מעל ה-Hero, שהופך לזכוכית כהה בגלילה. נוסף ניווט מהיר לדסקטופ (גם קישורים פנימיים חזקים).
- Hero במסך מלא, ומתחתיו רצועת נתונים (1998 · מספר הפרויקטים · 3 מחלקות · בארץ ובחו״ל).
- כרטיסי תחומים גבוהים, Bento של פרויקטים נבחרים, ופס כהה של אודות ולקוחות (הלוגואים לבנים, ולכן הם מוצגים על רקע כהה).
- סקשן קריאה לפעולה ו-Footer כהים. כתובת וטלפון (NAP) מופיעים ב-Footer.
- Reveal עדין בגלילה (מכבד prefers-reduced-motion).

## SEO ונתונים מובנים (`build.py`)
- Organization + ProfessionalService מורחב: כתובת, טלפון, מייסד, שנת הקמה, אזורי שירות, knowsAbout, contactPoint, sameAs (כולל LinkedIn).
- WebSite ו-WebPage בכל עמוד, כולל isPartOf, about ו-primaryImageOfPage.
- FAQPage בכל עמוד קטגוריה ושירות שיש בו שאלות ותשובות (18 עמודים), ובעמוד הבית.
- Service עם @id, serviceType ו-areaServed. ל-BlogPosting נוסף articleSection.
- ItemList של הלקוחות בעמוד הבית.
- תגיות og:type, og:locale, og:image:alt, twitter:card ו-theme-color. Preload לפונט ולתמונת ה-Hero.
- טקסט alt לתמונות שהיו בלי תיאור (תחומים, קטגוריות, ריילס).

## נראות ב-AI (ChatGPT, Claude, Perplexity, Google AI Overviews)
- `llms.txt`: מפה של החברה, השירותים, הקטגוריות, הפרויקטים והמדריכים.
- `robots.txt`: הרשאה מפורשת לסורקי ה-AI (OAI-SearchBot, GPTBot, ClaudeBot, PerplexityBot, Google-Extended ועוד).
- בלוק "B.Y בקצרה" בעמוד הבית: עובדות מפתח ותשובות קצרות שמבוססות על הטקסטים הקיימים.
