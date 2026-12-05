# GeoCalc – Geography Calculator & Class 12 Geography Learning App

An offline-first, Android-WebView-ready app built with plain HTML5, CSS3 and vanilla JavaScript.
No framework, no CDN, no login, no paid API. Out of the box it makes **no outside network calls** and needs **no Android permissions**.
If you set up the optional online question bank, it downloads public JSON files from GitHub (an APK then needs `INTERNET`).
Your data (history, favorites, saved results, settings, quiz scores) is stored on the device (`localStorage`); downloaded questions in IndexedDB.

> **Honest status note:** the web app is complete and tested in Chromium. **No APK was built** in this
> environment (no Android SDK / network). Section 6 explains how to turn this folder into an APK.

## 1. Features

- Dashboard: search, scientific-calculator shortcut, 10 category cards, Class 12 section, quick unit converter, recents, favorites.
- Scientific calculator (Casio fx-82MS style, **no `eval`** – own safe parser): + − × ÷, %, brackets, x², x³, √, ∛, xʸ, x⁻¹, x!, log, ln, 10ˣ, eˣ, sin/cos/tan + inverses, **hyp** (sinh, cosh, tanh + inverses), nCr, nPr, Pol(, Rec(, π, e, Deg/Rad/Gra, DRG►, ENG, a b/c, Ans, memory (MC, MR, M+, M−, STO/RCL, variables A–F, X, Y), scientific notation, history, SHIFT/ALPHA layers, keyboard input.
- 107 geography calculators in 14 groups (list in §3). Each has title, description, labelled inputs, unit selects, Calculate / Reset / Try example, result, formula, step-by-step solution, example, validation, readable errors, Copy / Share / Save. Charts can be downloaded as SVG/PNG.
- Class 12 section: statistics, population numericals, practical map calculations, 13 graph/diagram tools, GIS maths tools, formula reference (55 formulas), 15 generated numerical examples (7-part format, "New example" button), numerical practice, 26 MCQs, 16 viva questions, short notes, practical guide, chapter-wise calculator suggestions, revision page, GIS "calculator vs real software" guide, glossary (47 terms).
- **Question Bank & Quizzes** (`#/bank`; also linked from Home, Class 12 and Revision): MCQ, practical, numerical and viva practice; random, timed (45 s per question), chapter-wise and mistake-review quizzes; class / subject / chapter / topic / difficulty filters; local scores and chapter progress; optional updates from your public GitHub repository. See [question-bank/README.md](question-bank/README.md).
- Offline start on web hosting through a service worker, with a "new version" notice.
- Search, favorites, recents, history (last 300), saved results, decimal precision (0–10), scientific notation, angle unit, light / dark / auto theme.
- Languages: English (default), বাংলা, हिन्दी – centralized translation system (`js/translations.js`).

## 2. Folder structure

```
index.html            entry point (must stay at the ZIP root)
manifest.webmanifest  PWA manifest
css/style.css         design system, light/dark CSS variables
js/calculator.js      safe expression parser + number formatting + settings
js/converter.js       unit conversion tables
js/statistics.js      statistics helpers
js/history.js         storage layer (localStorage with in-memory fallback)
js/charts.js          SVG chart generators
js/icons.js           inline SVG icons
js/geography.js       categories A–E calculators      js/geography2.js  categories F–J
js/class12.js         Class 12 statistics, graph and GIS tools
js/engine.js          input validation + calculator runner
js/learn.js           formulas, examples, MCQ, viva, notes, glossary
js/translations.js    translation core   trans_ui.js / trans_calc.js / trans_res.js   Bengali + Hindi data
js/scientific.js      scientific calculator UI       js/ui.js  calculator page UI       js/app.js  router + screens
js/qbank_config.js    question bank address          js/qbank_core.js  validation, quiz, progress
js/qbank_sync.js      download + IndexedDB cache     js/qbank_ui.js    quiz screens
js/qbank_seed.js      GENERATED built-in questions   js/trans_qbank.js Bengali + Hindi quiz interface
js/pwa.js, sw.js      offline start + update notice
question-bank/        JSON data, schemas, setup guide
tools/build.js        validate questions, regenerate manifest, seed and service worker version
assets/icons/         icon.svg, icon-192.png, icon-512.png
tests/                smoke.js, accuracy.js, browser.js, sci_browser.js, coverage.js, extract.js,
                      qbank.js, qbank_browser.js, schema_check.py
```

## 3. Calculators

**Distance & Navigation** (8)

- Distance Between Two Coordinates — `a = sin²(Δφ/2) + cos φ₁ · cos φ₂ · sin²(Δλ/2)`
- Travel Distance Calculator — `Distance = Speed × Time`
- Travel Time Calculator — `Time = Distance ÷ Speed`
- Speed Calculator — `Speed = Distance ÷ Time`
- Bearing Calculator — `θ = atan2( sin Δλ · cos φ₂ , cos φ₁ · sin φ₂ − sin φ₁ · cos φ₂ · cos Δλ )`
- Compass Direction — `Index = round(θ ÷ 22.5) mod 16        θ = Index × 22.5°`
- Antipode Calculator — `φ′ = −φ        λ′ = λ + 180° (if λ ≤ 0) or λ − 180° (if λ > 0)`
- Destination Point (Bearing & Distance) — `φ₂ = asin( sin φ₁ cos δ + cos φ₁ sin δ cos θ )`

**Latitude & Longitude** (5)

- Decimal Degrees to DMS — `D = ⌊|DD|⌋      M = ⌊(|DD| − D) × 60⌋      S = ((|DD| − D) × 60 − M) × 60`
- DMS to Decimal Degrees — `DD = ±(D + M/60 + S/3600)`
- Coordinate Format Converter — `DD = D + M/60 + S/3600      DDM: minutes = (DD − D) × 60`
- Hemisphere Finder — `φ > 0 → Northern; φ < 0 → Southern; λ > 0 → Eastern; λ < 0 → Western`
- Coordinate Validation — `−90° ≤ φ ≤ 90°  and  −180° ≤ λ ≤ 180°`

**Earth & Globe** (4)

- Earth Size Calculator — `D = 2R      C = 2πR      A = 4πR²      V = (4/3)πR³`
- Horizon Distance Calculator — `d = √(2Rh + h²) ≈ √(2Rh)      with refraction: d ≈ √(2 · (7/6)R · h)`
- Earth Curvature Calculator — `drop = √(R² + d²) − R ≈ d² ÷ (2R)`
- Earth Rotation & Revolution — `v = 2πR cos φ ÷ T      rotation angle = 15° × hours (solar)      revolution angle = 360° × days ÷ 365.25`

**Map & Scale** (6)

- Real Distance from Map Distance — `Ground distance = Map distance × N      (scale RF = 1 : N)`
- Map Distance from Real Distance — `Map distance = Ground distance ÷ N`
- Scale Converter (RF, Statement, Linear) — `RF = Map distance ÷ Ground distance (same unit) = 1 : N`
- Map Area Calculator — `Ground area = Map area × N²`
- Contour Interval Calculator — `CI = (H max − H min) ÷ (n − 1)      n = (H max − H min) ÷ CI + 1`
- Map Resolution Calculator — `Pixel size = N × 25.4 mm ÷ DPI      or      Pixel size = Ground width ÷ Pixels`

**Area & Land Measurement** (8)

- Rectangle Area — `A = l × w      P = 2(l + w)      d = √(l² + w²)`
- Square Area — `A = s²      P = 4s      d = s√2`
- Triangle Area — `A = ½ b h      A = √(s(s−a)(s−b)(s−c))  with s = (a+b+c)/2      A = ½ a b sin C`
- Circle Area — `A = πr²      C = 2πr = πd`
- Polygon Area — `A = ½ |Σ (xᵢ·yᵢ₊₁ − xᵢ₊₁·yᵢ)|`
- Irregular Land Area — `Trapezoidal: A = d × (y₀/2 + y₁ + … + yₙ₋₁ + yₙ/2)`
- Land Unit Converter — `Value (target) = Value × (factor of source ÷ factor of target)      1 ha = 10 000 m², 1 acre = 4046.8564 m², 1 mi² = 2 589 988.11 m²`
- Field Area Calculator — `Trapezium: A = ½ (a + b) h`

**Population Geography** (12)

- Population Density Calculator — `Density = Population ÷ Area`
- Population Growth Calculator — `Compound: P = P₀ (1 + r/100)ᵗ     Linear: P = P₀ (1 + r·t/100)     Continuous: P = P₀ · e^(r·t/100)`
- Population Growth Rate — `Absolute growth = P₂ − P₁`
- Urban & Rural Population Percentage — `Urban % = Urban population ÷ Total population × 100`
- Birth Rate Calculator — `CBR = (Live births ÷ Mid-year population) × 1000`
- Death Rate Calculator — `CDR = (Deaths ÷ Mid-year population) × 1000`
- Natural Growth Rate — `Natural growth rate (per 1000) = CBR − CDR      Natural growth (%) = (CBR − CDR) ÷ 10`
- Doubling Time Calculator — `Exact: t = ln 2 ÷ ln(1 + r/100)      Rule of 70: t ≈ 70 ÷ r`
- Net Migration Rate — `Net migration = Immigrants − Emigrants`
- Population Distribution Calculator — `Share (%) = Region population ÷ Total population × 100      Density = Population ÷ Area`
- Sex Ratio Calculator — `Sex ratio = (Number of females ÷ Number of males) × 1000`
- Literacy Rate Calculator — `Crude literacy rate = Literates ÷ Total population × 100`

**Time & Time Zones** (7)

- Time Zone Converter — `UTC = Local time − UTC offset      Target local time = UTC + target offset`
- Time Difference Between Cities — `Difference = UTC offset of B − UTC offset of A`
- International Date Line Calculator — `Nominal zone Z = round(λ ÷ 15°) hours from UTC      Time at B = Time at A − Z(A) + Z(B)`
- Sunrise and Sunset Calculator — `cos H = cos 90.833° ÷ (cos φ · cos δ) − tan φ · tan δ`
- Day Length Calculator — `Day length = 2H ÷ 15° hours      cos H = cos 90.833° ÷ (cos φ cos δ) − tan φ tan δ`
- Solar Time Calculator — `LMT = Standard time + 4 min × (λ − λstd)      Apparent solar time = LMT + Equation of Time`
- Longitude-Based Time Difference — `Time difference = Δλ × 4 minutes = Δλ ÷ 15 hours`

**Climate & Weather** (11)

- Temperature Converter — `°F = °C × 9/5 + 32      °C = (°F − 32) × 5/9      K = °C + 273.15`
- Temperature Difference Calculator — `ΔT = T₂ − T₁      Δ°F = Δ°C × 9/5      ΔK = Δ°C`
- Rainfall Unit Converter — `1 in = 25.4 mm      1 mm = 1 L/m² = 10 m³/ha`
- Average Temperature Calculator — `Mean = Σ T ÷ n      Daily mean = (T max + T min) ÷ 2`
- Temperature Range Calculator — `Range = T max − T min      Annual range = warmest monthly mean − coldest monthly mean`
- Relative Humidity Calculator — `RH = (Actual vapour content ÷ Saturation capacity) × 100`
- Wind Speed Converter — `1 m/s = 3.6 km/h      1 kn = 1.852 km/h      Beaufort B ≈ (v ÷ 0.836)^(2/3), v in m/s`
- Atmospheric Pressure Converter — `1 atm = 1013.25 hPa = 101 325 Pa = 760 mmHg      1 mb = 1 hPa`
- Mean Annual Temperature — `MAT = (T₁ + T₂ + … + T₁₂) ÷ 12`
- Temperature Anomaly Calculator — `Anomaly = Observed − Baseline mean      z = Anomaly ÷ σ (if a baseline list is given)`
- Temperature with Altitude (Lapse Rate) — `T₂ = T₁ − (h₂ − h₁) ÷ 1000 × L`

**Physical Geography** (10)

- Elevation Calculator — `Ascent = Σ positive changes      Descent = Σ |negative changes|      Net = last − first`
- Altitude from Air Pressure — `h = 44330.77 × [1 − (P ÷ P₀)^0.190284]`
- Height Difference Calculator — `Δh = h₂ − h₁`
- Slope & Gradient Calculator — `Gradient = Vertical rise ÷ Horizontal distance`
- River Gradient Calculator — `Gradient = (Elevation at source − Elevation at mouth) ÷ River length`
- Relief Calculator — `Relief H = H max − H min      Relief ratio = H ÷ L`
- Vertical Exaggeration Calculator — `VE = Horizontal scale denominator ÷ Vertical scale denominator = (Vertical scale ÷ Horizontal scale)`
- Drainage Density Calculator — `Dd = ΣL ÷ A      Stream frequency Fs = N ÷ A      Drainage texture T = N ÷ P`
- Stream Order Calculator — `Rb = Nᵤ ÷ Nᵤ₊₁      Mean Rb = average of the Rb values`
- Relative Relief & Dissection Index — `Relative relief = H max − H min (within the grid cell)`

**Unit Converter** (1)

- Geography Unit Converter — `Target = Value × (factor of source unit ÷ factor of target unit)      °F = °C × 9/5 + 32      K = °C + 273.15`

**Spatial Information Technology (GIS)** (7)

- GIS Unit Conversion — `Target = Value × (factor of source unit ÷ factor of target unit)      °F = °C × 9/5 + 32      K = °C + 273.15`
- GIS Area Calculation (Lat/Lon Polygon) — `A = |R²/2 · Σ (λ₂ − λ₁)(2 + sin φ₁ + sin φ₂)|`
- Buffer Distance & Buffer Area — `Point: A = πr²      Line (length L): A = 2rL + πr²      Polygon (area A₀, perimeter P): A = A₀ + P·r + πr²`
- Coordinate Reference Information (UTM Zone) — `Zone = ⌊(λ + 180) ÷ 6⌋ + 1      Central meridian = 6 × Zone − 183`
- Raster Cell Area — `Cell area = (cell size)²      Total area = Cell area × columns × rows      Cells = Area ÷ Cell area`
- Spatial Data Measurement (Degree Length & Map Distortion) — `1° latitude ≈ 111 132.92 − 559.82 cos 2φ + 1.175 cos 4φ − 0.0023 cos 6φ (m)`
- Overlay Analysis Areas (Union, Intersect, Difference) — `Union = A + B − Overlap`

**Statistical Calculations** (15)

- Arithmetic Mean — `Mean x̄ = Σx ÷ n`
- Weighted Mean — `Weighted mean = Σ(w·x) ÷ Σw`
- Median — `n odd: median = value at position (n+1)/2`
- Mode — `Mode = value with the highest frequency`
- Range — `Range = Highest − Lowest      Coefficient of range = (H − L) ÷ (H + L)`
- Quartile — `IQR = Q3 − Q1      Quartile deviation = (Q3 − Q1) ÷ 2`
- Variance — `σ² = Σ(x − x̄)² ÷ n      s² = Σ(x − x̄)² ÷ (n − 1)`
- Standard Deviation — `σ = √(Σ(x − x̄)² ÷ n)      s = √(Σ(x − x̄)² ÷ (n − 1))`
- Coefficient of Variation — `CV = (σ ÷ x̄) × 100`
- Percentage Calculation — `X% of Y = X × Y ÷ 100      Part ÷ Whole × 100      Change % = (New − Old) ÷ Old × 100`
- Ratio and Proportion — `Ratio a : b = (a ÷ g) : (b ÷ g), g = HCF      Proportion: x = (b × c) ÷ a      Share of a = Total × a ÷ (a + b)`
- Data Classification — `k = 1 + 3.322 × log₁₀(n)      Class width = Range ÷ k`
- Frequency Distribution — `Mean = Σ f·m ÷ Σ f      Median = L + [(N/2 − cf) ÷ f] × h      Mode = L + [(f₁ − f₀) ÷ (2f₁ − f₀ − f₂)] × h`
- Cumulative Frequency — `Less-than cf at the upper limit = Σ f up to that class`
- Population Data Analysis — `Growth % = (Pₜ − Pₜ₋₁) ÷ Pₜ₋₁ × 100      CAGR = [(P_last ÷ P_first)^(1/years) − 1] × 100`

**Data Processing & Graphs** (13)

- Simple Bar Diagram — `Bar height ∝ value (the scale starts at zero)`
- Multiple Bar Diagram — `Bars of each group share the same scale`
- Compound Bar Diagram — `Bar height = Σ parts`
- Line Graph — `Points (x, y) joined by straight lines`
- Polygraph — `One line per series on a common scale`
- Pie Diagram — `Sector angle = (Value ÷ Total) × 360°`
- Percentage Circle — `Percentage = Part ÷ Whole × 100      Angle = % × 3.6°`
- Histogram — `Height = frequency (equal widths) or frequency ÷ class width (unequal widths)`
- Frequency Polygon — `Class mark = (lower + upper) ÷ 2; add an empty class at each end`
- Flowchart — `First and last steps are drawn as start/end terminals`
- Dot Map — `Dots = round(Value ÷ Dot value)`
- Choropleth Map — `Class width = (Max − Min) ÷ number of classes`
- Isopleth Map — `Crossing point between two grid values a and b: t = (L − a) ÷ (b − a)`

## 4. Formula reference

**Population**

| Name | Formula | Units |
|---|---|---|
| Population density | `Density = Population ÷ Area` | Persons per km² |
| Physiological density | `Total population ÷ Net cultivated area` | Persons per km² of cultivated land |
| Absolute growth | `P₂ − P₁` | P₁, P₂ = populations at two dates |
| Growth rate (decadal) | `(P₂ − P₁) ÷ P₁ × 100` | % over the period |
| Annual growth rate (arithmetic) | `Growth % ÷ number of years` | % per year |
| Compound annual growth | `[(P₂ ÷ P₁)^(1/t) − 1] × 100` | t = years |
| Population projection | `P = P₀ (1 + r/100)ᵗ` | r = annual rate %, t = years |
| Crude birth rate | `CBR = Births ÷ Mid-year population × 1000` | Per 1000 persons |
| Crude death rate | `CDR = Deaths ÷ Mid-year population × 1000` | Per 1000 persons |
| Natural growth rate | `CBR − CDR` | Per 1000 (÷ 10 for %) |
| Doubling time | `t = ln 2 ÷ ln(1 + r/100) ≈ 70 ÷ r` | r = growth rate % |
| Net migration rate | `(Immigrants − Emigrants) ÷ Population × 1000` | Per 1000 |
| Sex ratio (India) | `Females ÷ Males × 1000` | Females per 1000 males |
| Literacy rate (crude) | `Literates ÷ Total population × 100` | % |
| Literacy rate (effective) | `Literates ÷ (Population − Population aged 0–6) × 100` | % |
| Urban population percentage | `Urban ÷ Total × 100` | % |

**Map & Scale**

| Name | Formula | Units |
|---|---|---|
| Representative Fraction | `RF = Map distance ÷ Ground distance = 1 : N` | Same unit on both sides |
| Ground distance | `Map distance × N` | N = scale denominator |
| Map distance | `Ground distance ÷ N` | N = scale denominator |
| Ground area | `Map area × N²` | Area scale is the square of the length scale |
| Contour interval | `(H max − H min) ÷ (n − 1)` | n = number of contours |
| Pixel size | `N × 25.4 mm ÷ DPI` | DPI = dots per inch |

**Physical**

| Name | Formula | Units |
|---|---|---|
| Gradient | `Vertical interval ÷ Horizontal distance` | No unit (ratio) |
| Slope percentage | `Gradient × 100` | % |
| Slope angle | `tan⁻¹(Gradient)` | Degrees |
| Relief | `H max − H min` | Metres |
| Vertical exaggeration | `VE = Horizontal scale denominator ÷ Vertical scale denominator` | × (times) |
| Drainage density | `Dd = Total stream length ÷ Basin area` | km per km² |
| Bifurcation ratio | `Rb = Nᵤ ÷ Nᵤ₊₁` | Nᵤ = streams of order u |

**Earth**

| Name | Formula | Units |
|---|---|---|
| Great-circle distance | `d = R · c, with c from the Haversine formula` | R = 6371 km |
| Earth circumference | `C = 2πR` | R = 6371 km → about 40 030 km |
| Surface area / volume | `A = 4πR², V = (4/3)πR³` | Sphere |
| Horizon distance | `d ≈ √(2Rh)` | h = eye height |

**Time**

| Name | Formula | Units |
|---|---|---|
| Time difference from longitude | `4 minutes per degree (15° = 1 hour)` | Δλ in degrees |
| Local mean time | `LMT = Standard time + 4 min × (λ − λstd)` | East of standard meridian = ahead |

**Climate**

| Name | Formula | Units |
|---|---|---|
| Celsius ↔ Fahrenheit | `°F = °C × 9/5 + 32` | K = °C + 273.15 |
| Annual range of temperature | `Warmest month − Coldest month` | °C |
| Relative humidity | `Actual vapour ÷ Capacity × 100` | % |
| Normal lapse rate | `6.5 °C fall per 1000 m rise` | °C per 1000 m |

**Statistics**

| Name | Formula | Units |
|---|---|---|
| Mean | `x̄ = Σx ÷ n` |  |
| Weighted mean | `Σ(w·x) ÷ Σw` |  |
| Median | `Middle value of sorted data` |  |
| Grouped median | `L + [(N/2 − cf) ÷ f] × h` | L = lower limit of median class |
| Grouped mode | `L + [(f₁ − f₀) ÷ (2f₁ − f₀ − f₂)] × h` | Modal class |
| Variance / Standard deviation | `σ² = Σ(x − x̄)² ÷ n, σ = √σ²` |  |
| Coefficient of variation | `CV = σ ÷ x̄ × 100` | % |
| Sturges’ rule | `k = 1 + 3.322 log₁₀ n` | k = number of classes |

**Graphs**

| Name | Formula | Units |
|---|---|---|
| Pie diagram sector angle | `Value ÷ Total × 360°` | Degrees |
| Percentage circle angle | `Percentage × 3.6°` | Degrees |
| Dot map | `Dots = Value ÷ Value of one dot` |  |
| Choropleth class width | `(Max − Min) ÷ number of classes` |  |

**GIS**

| Name | Formula | Units |
|---|---|---|
| Raster cell area | `(Cell size)²` | m² |
| Buffer area (point) | `πr²` | r = buffer distance |
| UTM zone | `⌊(λ + 180) ÷ 6⌋ + 1` | 6° wide zones |
| Union / intersect | `A ∪ B = A + B − A ∩ B` | Overlay analysis |

## 5. Testing

Run from the project folder (Node 18+; browser tests need Playwright + Chromium):

```
node tests/smoke.js        # every calculator runs its built-in example (107 calculators)
node tests/accuracy.js     # 2775 numeric/validation checks against known values
node tests/coverage.js     # translation coverage per string group  (add a group name to list gaps)
node tests/browser.js      # opens all 107 calculators at 360 px, clicks Try example, checks results,
                           # horizontal overflow, console errors, external requests (must be 0)
node tests/sci_browser.js  # scientific keypad (incl. hyp, nCr), favorites and history persistence
node tests/qbank.js        # question data, answers, validation, quiz logic, progress, download/cache
node tests/qbank_browser.js   # quizzes, caching, errors, offline, service worker, bn/hi at 320 px, file://
python3 tests/schema_check.py # data against JSON Schemas (needs the jsonschema package)
node tools/build.js --check   # generated files are current
```

**After editing any app file run `node tools/build.js`**, otherwise installed web copies keep the old files.

Results at the time of packaging: smoke – all examples OK; accuracy – 2775 passed, 0 failed; browser – 107/107 calculators OK, no page errors, no horizontal overflow, 0 external requests; keypad checks 12+3×4=24, sin 30=0.5, sinh 0=0, 2^10=1024, 5 nCr 2=10.
Question bank: see the pass counts printed by the two `qbank` tests; raw.githubusercontent.com is **simulated** in them.

## Host on GitHub Pages

1. Upload the contents of this folder to a public repository, with `index.html` at its root.
2. Repository **Settings → Pages → Build and deployment → Deploy from a branch**, choose `main` and `/ (root)`, Save.
3. Open `https://YOUR-USER.github.io/YOUR-REPO/` once while online. It then starts offline; use the browser's **Install app** / **Add to Home screen**.

### Manual test checklist

- [ ] Home loads offline (airplane mode) with no console errors.
- [ ] Search "bearing", "population", "ঘনত্ব" returns calculators.
- [ ] Open each category; open a calculator; **Try example** → **Calculate** shows result, formula, steps.
- [ ] Empty / letters / negative where not allowed / divide by zero → readable error, no crash.
- [ ] Copy, Share, Save work; Saved appears in History → Saved Results.
- [ ] Star a calculator → appears in Favorites after restarting the app.
- [ ] Scientific: SHIFT+sin → sin⁻¹; hyp+sin → sinh; Deg/Rad/Gra changes sin(90); 1÷0 shows Math error; Ans, M+, MR, MC.
- [ ] Settings: language en/bn/hi, theme light/dark/auto, decimals, notation, angle unit persist after restart.
- [ ] Class 12: every sub-screen opens; MCQ round completes; numerical practice checks an answer; "New example" changes numbers.
- [ ] Rotate / small phone (320 px): no sideways scrolling; buttons ≥ 44 px.

## 6. Build an APK from this folder (not done here)

Option A – Android Studio WebView
1. New Project → *Empty Views Activity* (Kotlin or Java), min SDK 24.
2. Copy this whole folder's contents into `app/src/main/assets/geocalc/` (`index.html` at `assets/geocalc/index.html`).
3. In `MainActivity` add a `WebView`, then:
   ```kotlin
   webView.settings.javaScriptEnabled = true
   webView.settings.domStorageEnabled = true     // required for localStorage
   webView.settings.allowFileAccess = true
   webView.loadUrl("file:///android_asset/geocalc/index.html")
   ```
4. If you set `baseUrl` for the online question bank, add `<uses-permission android:name="android.permission.INTERNET" />`. Add no other `<uses-permission>` entries (the optional "Use my location" button needs `ACCESS_COARSE_LOCATION` plus a WebChromeClient geolocation callback – skip it and the button simply reports that location is unavailable).
5. Build → Generate Signed Bundle / APK. Use `assets/icons/icon-512.png` for the launcher icon (Image Asset tool).

Option B – Capacitor: `npm i @capacitor/core @capacitor/cli @capacitor/android`, `npx cap init GeoCalc com.example.geocalc --web-dir=.`, `npx cap add android`, `npx cap sync`, `npx cap open android`, then build in Android Studio.

Option C – a "website to APK" packager that accepts a ZIP with `index.html` at the root: upload `GeoCalc.zip`.

## 7. Known limitations (please read)

- **APK not built** (see above). PNG icons were generated from `icon.svg`.
- **Online question bank not tried against real GitHub**: the build environment could not reach raw.githubusercontent.com. Check it once after publishing, and again inside the APK (downloads from a `file://` page are untested on Android).
- The question set is a starter sample (53 per language) plus the older built-in English MCQ and viva. Questions are not matched to any official syllabus year. Bengali and Hindi were machine-written and machine-reviewed, not checked by a native speaker.
- A timed quiz is a self-practice timer, not exam security.
- **Translation coverage (Bengali/Hindi):** all interface text, category and calculator titles, input labels, dropdown options, error messages and the most common result labels are translated (see `node tests/coverage.js`). Many long calculator descriptions, "variable" explanations, some notes, glossary/notes/viva/MCQ bodies and aliases still fall back to English. The text was machine-written and has not been reviewed by a native speaker – please proofread before publishing. Add missing strings with `GC.addTr([[en, bn, hi]])`.
- Geodesic results use a spherical Earth (R = 6371 km) and are labelled approximate (≈0.5 % error). Sunrise/sunset accuracy ≈ ±2 min. Time-zone lists use fixed standard offsets (no daylight-saving database).
- Dot, choropleth and isopleth tools produce schematic diagrams; real maps and overlays need GIS software (the GIS screen explains which tools are mathematics only).
- Sharing uses the Web Share API when the WebView supports it, otherwise copies to the clipboard.
- Tested in Chromium only; not tested on a physical Android device.

## 8. License

MIT – see `LICENSE`.
