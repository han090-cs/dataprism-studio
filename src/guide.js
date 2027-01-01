/* ================= GUIDE (English / မြန်မာ) ================= */
const GUIDE={
en:{
 title:'How to use Statbook',
 intro:'Statbook runs entirely in your browser. Load a table of data, and it summarizes it, tests ideas and draws charts. Nothing is uploaded anywhere. This page walks through a complete analysis and explains how to read the results.',
 startT:'Do a full analysis in 8 steps',
 start:[
  ['Load your data','Tap Open file, drop a file anywhere on the page, or use Paste CSV. CSV, TSV and semicolon files work, and so do Excel files (.xlsx, .xls; the reader is built in, so it works offline). The first row must hold column names.'],
  ['Check the column types','Open the Data tab. Every column is Numeric (numbers you can average) or Category (labels such as group or sex). Fix any wrong guess with the dropdown. Codes like student ID 1, 2, 3 should be Category.'],
  ['Check data quality','Open the EDA tab and go through its six steps. Quality lists duplicates, empty cells, text hiding in number columns, codes such as 999, spelling variants and outliers. Most have a one-tap fix, and every fix can be undone. The older “Data quality check” in Explore is still there.'],
  ['Clean the data (only if needed)','In Data, use “Clean and prepare”: fill or remove missing values, remove duplicates, filter rows, handle outliers, add log or z-score columns, make groups from numbers. Every step is logged, and Reset returns to the original file.'],
  ['Read the Auto report','The Auto report shows key findings, distributions, correlations, group differences and category associations. Treat it as a map of where to look, not as final conclusions.'],
  ['Ask a specific question','Use the table below to choose the right test, then open Hypothesis tests, Confidence intervals or Regression. Results update as soon as you change a column.'],
  ['Check the assumptions and the size of the effect','Use Shapiro–Wilk and the Q–Q plot for normality and Levene for equal spread. If they fail, use the rank-based version. Report the effect size and confidence interval, not only the p-value.'],
  ['Save your work','Download the cleaned CSV from Data, save the report as an HTML file from the Auto report, or copy the key findings. Note the cleaning log so that someone else can repeat your steps.']
 ],
 helperT:'Which test should I use?',
 helperIntro:'Find your question, then tap the button to open the suggested test with your data.',
 helper:[
  ['Is the average of one column different from a known value?','One-sample t-test (Wilcoxon signed-rank if the data are clearly skewed)',['tests','t','t1']],
  ['Do two separate groups have different averages?','Two-sample t-test with Welch. Use Mann–Whitney if the data are skewed or very small',['tests','t','t2']],
  ['Same people measured twice (before and after)?','Paired t-test. Use Wilcoxon signed-rank if the changes are skewed',['tests','t','pt']],
  ['Do three or more groups have different averages?','One-way ANOVA with Tukey HSD. Use Kruskal–Wallis if the data are skewed, and Levene to check the spread',['tests','t','an']],
  ['Are two number columns related?','Correlation test (Pearson, or Spearman for ranks and outliers). Then regression to describe the relationship',['tests','t','cr']],
  ['Are two category columns related?','Chi-square test. Use Fisher exact for a 2×2 table with small counts',['tests','t','cs']],
  ['Do two groups have different success rates (percentages)?','Two-proportion z-test',['tests','t','p2']],
  ['Is my data roughly normal?','Shapiro–Wilk test together with the Q–Q plot',['tests','t','sw']],
  ['Predict a number from other columns','Multiple linear regression',['reg','r','multi']],
  ['Predict a yes/no outcome','Logistic regression',['reg','r','logit']],
  ['Same people measured 3 or more times?','Friedman test (rank-based repeated measures)',['tests','t','fr']],
  ['Same people answered yes/no twice?','McNemar’s test',['tests','t','mc']],
  ['Do two grouping columns both affect a number, and do they interact?','Two-way ANOVA',['adv','a','tw']],
  ['Do survey items measure one idea?','Cronbach’s alpha',['adv','a','cr']],
  ['Too many numeric columns to understand?','Principal component analysis (PCA)',['adv','a','pca']],
  ['Are there natural groups in my rows?','k-means clustering',['adv','a','km']],
  ['What will the next values be?','Exponential-smoothing forecast. Check trend and season first',['adv','a','fc']],
  ['Can I trust my regression?','Regression diagnostics: VIF, outliers, influence, residuals',['reg','r','diag']],
  ['What is wrong with my data?','EDA, step 2 (Quality): duplicates, gaps, odd codes like 999, typos and outliers, each with a one-tap fix you can undo',['eda','e','quality']],
  ['Which columns are related to each other?','EDA, step 4 (Relationships): one 0 to 1 strength for every pair, numbers and categories together, with corrected p-values',['eda','e','rel']],
  ['What explains my outcome column?','EDA, step 5 (Target): every other column ranked by how strongly it goes with the outcome',['eda','e','target']],
  ['How precise is my estimate?','Confidence intervals: mean, difference, proportion, median',['ci','c','mc']],
  ['How many people do I need?','Power and sample size for two means, or sample size for a mean or proportion',['ci','c','pw']]
 ],
 openBtn:'Open',
 readT:'How to read the results',
 read:[
  ['p-value','How surprising your data would be if nothing were going on (the null hypothesis H₀ is true). A small p, below your α (usually 0.05), means the result is unlikely to be luck alone. It is not the chance that H₀ is true, and it says nothing about how big the effect is.'],
  ['α (significance level)','The cut-off you choose before looking, usually 0.05. If p < α the app says “Reject H₀”. If not, it says “Fail to reject H₀”, which means there is not enough evidence. It does not prove there is no difference.'],
  ['Effect size','How big the difference or relationship is, whatever the sample size. Cohen’s d: 0.2 small, 0.5 medium, 0.8 large. η²: 0.01, 0.06, 0.14. A huge sample can make a tiny effect significant, so always read this.'],
  ['Confidence interval','A range of plausible values for the true quantity. A 95% interval means that if you repeated the study many times, about 95% of such intervals would contain the true value. If the interval for a difference excludes 0, the difference is significant at that level.'],
  ['Assumptions','t-tests and ANOVA expect roughly normal data (or a fairly large n), and independent observations. Welch and Levene handle unequal spread. If the assumptions fail, use the rank-based test.'],
  ['Many tests at once','Run 20 tests and about one will look significant by chance. Use the adjusted p-values (Tukey, Bonferroni) when you compare many groups or pairs.'],
  ['Correlation is not causation','Two things moving together does not mean one causes the other. Only a well-designed experiment can support a causal claim.'],
  ['Small samples','With small n, tests miss real effects and intervals are wide. A non-significant result may only mean you need more data. Use the power calculator to plan.']
 ],
 tabsT:'What each tab does',
 tabs:[
  ['Auto report','Instant summary of the whole file, with key findings you can copy and a report you can save.'],
  ['Data','Load, paste, fix column types, clean, transform, filter and save the data.'],
 ['EDA','Guided exploration in six steps: Overview of every column, Quality checklist with one-tap fixes (duplicates, gaps, odd codes, typos, outliers), Distributions, a 0 to 1 strength for every pair of columns, the drivers of one target column, and a Findings list you can copy as Markdown or save as HTML.'],
  ['Explore','Describe a column, summaries by group, frequency tables, crosstabs, correlation matrix and a data-quality check.'],
  ['Charts','Histogram, box plot, scatter, bar, line, group means with intervals.'],
  ['Probability','Distribution calculator (normal, t, χ², F, exponential, uniform, binomial, Poisson), Bayes, counting, simulation.'],
  ['Hypothesis tests','{NT} tests with null distribution, p-value, effect size and a plain-language reading.'],
  ['Confidence intervals','Intervals for means, differences, proportions, spread and medians, plus sample-size and power planning.'],
  ['Regression','Simple, multiple and logistic regression with predictions and diagnostics.'],
 ['Advanced','Two-way ANOVA, Cronbach’s alpha, PCA, k-means clustering, and time-series tools: decomposition, autocorrelation and forecasting.'],
 ['AI assistant','Explains your data and results in plain language using a model that runs on your own computer. Needs the app and a local model.'],
  ['Physics & Chemistry','Calculators for motion, circuits, waves, decay, gases, solutions, pH, kinetics and uncertainty.']
 ],
 glossT:'Glossary',
 gloss:[
  ['Mean','The sum divided by the count. Sensitive to extreme values.'],
  ['Median','The middle value when sorted. Robust to extreme values.'],
  ['Standard deviation (SD)','The typical distance of values from the mean. Bigger means more spread.'],
  ['Standard error (SE)','How much the sample mean would vary between samples: SD divided by √n.'],
  ['Quartiles and IQR','Q1 and Q3 mark the middle 50% of the data. IQR = Q3 − Q1.'],
  ['Skewness','How lopsided the distribution is. 0 is symmetric; positive means a long right tail.'],
  ['Outlier','A value far from the rest. Check whether it is an error before removing it.'],
  ['Null hypothesis (H₀)','The “nothing is going on” claim that the test tries to find evidence against.'],
  ['Type I and II error','Type I: finding an effect that is not there (rate α). Type II: missing a real effect (rate β).'],
  ['Power','The chance of detecting a real effect, 1 − β. Aim for 80% or more.'],
  ['Degrees of freedom (df)','The amount of independent information behind an estimate. Usually n minus the number of estimated parameters.'],
  ['R²','The share of the variation in the outcome that a regression model explains.'],
  ['Odds ratio','In logistic regression, the factor by which the odds of “yes” change for a one-unit increase.']
 ],
 aiT:'Use a local AI model (optional)',
 ai:[
  ['Install a model runner','Install Ollama (ollama.com) or LM Studio on your computer. They run AI models on your own machine, and need no internet after the download.'],
  ['Download a model','For example run “ollama pull qwen2.5:3b” (about 2 GB, fine with 8 GB of memory) or “qwen2.5:7b” for better answers. In LM Studio, search for a Qwen or Gemma model and load it.'],
  ['Start Statbook with serve.py','Double-click start-windows.bat (or run “python serve.py”). It opens the app and links it to your AI server automatically.'],
  ['Open the AI assistant tab','Press Find local AI, then ask a question. Every result card also has an “Explain with AI” button.'],
  ['Know the limits','Statbook does all the calculations and the model only explains them. Small models can be wrong, and their Burmese is usually weaker than their English, so check important answers.']
 ],
 advT:'Advanced tools: what each one is for',
 adv:[
  ['Two-way ANOVA','Two grouping columns (for example diet and sex) and one numeric outcome. Shows each factor’s effect and whether the effect of one depends on the other (interaction). Works with unequal group sizes.'],
  ['Cronbach’s alpha','Do several questionnaire items measure one idea? Gives alpha with a confidence interval and shows which item would raise or lower it.'],
  ['PCA','Compresses several numeric columns into a few components. Shows which columns carry the same information, and plots many columns in two dimensions. Can add the scores as new columns.'],
  ['k-means','Finds groups of similar rows. The elbow chart and silhouette score guide the choice of k. Can add the cluster labels as a new column.'],
  ['Decomposition','Splits a time series into trend, a repeating season and the remainder.'],
  ['Autocorrelation','Shows whether each value depends on earlier ones. The Ljung–Box test asks whether the series is only noise.'],
  ['Forecast','Exponential smoothing (level, trend, season) with prediction intervals. Hold out the last points to see how well it would have done.'],
  ['Friedman and McNemar (in Hypothesis tests)','Friedman: the same subjects under 3 or more conditions. McNemar: the same subjects answering yes/no twice.'],
  ['Regression diagnostics (in Regression)','VIF, outliers, influential rows, residual normality, constant spread and independence for a linear model.']
 ],
 dtT:'If your data is awkward',
 dt:[
  ['File formats','CSV, TSV, semicolon or pipe files, text aligned with spaces, JSON (a list of records), Excel, and pasted text. Older Windows text encodings and UTF-16 files are detected automatically. Myanmar, Arabic and full-width digits are read as numbers.'],
  ['No header, or a title above it','If the first row is all numbers it is treated as data. If a title sits above the header, use Data → “Use a lower row as the column names”.'],
  ['Wide to long','Columns such as week1, week2, week3 can be stacked into one value column with Data → “Stack columns into long format”.'],
  ['Dates','Data → “Extract date parts” makes year, month, weekday and days-since-start columns. Sort the rows by a date first if you use the time-series tools.'],
  ['Undo and projects','Every cleaning step can be undone. “Save project” in the Data tab stores the data, the cleaning log and your tool settings in one .statbook.json file. Open it later by dropping it on the page.'],
  ['Excel with several sheets','A picker asks which sheet to load. Switch sheets later in the Data tab.'],
  ['Big files','Files up to about 60 MB load. Taking a random sample of rows (Data) keeps the tools fast on a phone.']
 ],
 edaT:'EDA: the six steps',
 eda:[
  ['1 Overview','Rows, columns, empty cells, duplicates and a one-line verdict. A table with every column: type, empty count, distinct values, mean or most common value, range, a small histogram and warning flags. Sort it to find the messiest columns first.'],
  ['2 Quality','A checklist grouped by Rows, Missing data, Column types and codes, Categories, Outliers and shape, Redundancy. Each item says why it matters and offers a fix. Also: a map of where the gaps are, tests for whether gaps depend on other columns, and an outlier explorer that lists the most extreme rows.'],
  ['3 Distributions','A chart for every column. Filter to numbers, categories or flagged columns, or split every number by a group to compare shapes side by side. Shapiro–Wilk, skewness, tails and two-hump hints are shown for each number.'],
  ['4 Relationships','A matrix with one strength from 0 to 1 for every pair, whatever the types: Spearman ρ (or a curved-pattern check) for two numbers, η for a number by group, Cramér’s V for two categories. p-values are corrected for the number of pairs (Benjamini–Hochberg, shown as q). Tap a pair for its chart, numbers and a plain reading.'],
  ['5 Target','Pick the column you care about. Every other column is ranked by strength, with p and q. A button opens the matching regression on the strongest numeric drivers.'],
  ['6 Findings','Everything found so far in plain sentences. Untick what you do not want, add notes, then copy as Markdown or save as .md or .html. The report also lists your cleaning steps.'],
  ['Fixes and undo','Fixes work on a working copy, appear in the cleaning log and in the report, and “Undo last fix” (bottom of the tab) steps back one at a time. “Reset to original” in the Data tab returns to the file you loaded.'],
  ['New cleaning steps (Data tab)','Remove mostly-empty rows, turn a text column into numbers, treat a code such as 999 as missing, merge spelling variants, replace one value with another.']
 ],
 limitsT:'Good to know',
 limits:[
  'Most tools assume each row is an independent observation. Friedman, McNemar, Cronbach’s alpha and the time-series tools cover some repeated or ordered data, but mixed-effects models are not included.',
  'Missing values are skipped test by test. Cleaning can change the results, so keep the log.',
  'Excel files load one sheet at a time (you choose which). Dates are easiest to analyze after Data → Extract date parts.',
  'Very large files (hundreds of thousands of rows) can be slow on a phone.',
  'This is a learning and quick-analysis tool. For clinical, legal or published research decisions, confirm with dedicated software or a statistician.'
 ]},
my:{
 title:'Statbook အသုံးပြုနည်း',
 intro:'Statbook က သင့်ဘရောက်ဇာထဲမှာပဲ အလုပ်လုပ်ပါတယ်။ ဒေတာဇယားတစ်ခု ထည့်လိုက်ရင် အနှစ်ချုပ်ပေးတယ်၊ အယူအဆတွေကို စမ်းသပ်ပေးတယ်၊ ဇယားပုံတွေ ဆွဲပေးတယ်။ ဘယ်ကိုမှ upload မလုပ်ပါဘူး။ ဒီစာမျက်နှာမှာ ခွဲခြမ်းစိတ်ဖြာမှုတစ်ခုလုံးကို အဆင့်ဆင့်ပြထားပြီး ရလဒ်ကို ဘယ်လိုဖတ်ရမလဲ ရှင်းပြထားပါတယ်။',
 startT:'အဆင့် ၈ ဆင့်နဲ့ အပြည့်အစုံ ခွဲခြမ်းစိတ်ဖြာနည်း',
 start:[
  ['ဒေတာ ထည့်ပါ','Open file ကို နှိပ်ပါ၊ ဖိုင်ကို စာမျက်နှာပေါ်ကို ဆွဲချပါ (drop)၊ ဒါမှမဟုတ် Paste CSV နဲ့ ကူးထည့်ပါ။ CSV၊ TSV၊ semicolon ဖိုင်တွေရော Excel (.xlsx၊ .xls) ဖိုင်ပါ ရပါတယ် (reader ပါပြီးသားမို့ offline လည်း ရပါတယ်)။ ပထမတန်းက ကော်လံနာမည်တွေ ဖြစ်ရပါမယ်။'],
  ['ကော်လံအမျိုးအစားကို စစ်ပါ','Data tab ကိုဖွင့်ပါ။ ကော်လံတိုင်းက Numeric (ပျမ်းမျှတွက်လို့ရတဲ့ ဂဏန်း) ဒါမှမဟုတ် Category (အုပ်စု၊ ကျား/မ လိုမျိုး အမည်တွေ) ဖြစ်ပါတယ်။ မှားနေရင် dropdown နဲ့ ပြင်ပါ။ ကျောင်းသားအမှတ်စဉ် 1၊ 2၊ 3 လို ကုဒ်တွေကို Category လုပ်ရပါမယ်။'],
  ['ဒေတာအရည်အသွေး စစ်ပါ','EDA tab ကိုဖွင့်ပြီး အဆင့် ၆ ခုကို အစဉ်လိုက်သွားပါ။ Quality မှာ ထပ်နေတဲ့အတန်း၊ ဗလာအကွက်၊ ဂဏန်းကော်လံထဲက စာသား၊ 999 လို code၊ စာလုံးပေါင်းကွဲတာနဲ့ outlier တွေကို ပြပါတယ်။ အများစုက တစ်ချက်နှိပ်ပြင်လို့ရပြီး ပြင်ထားတာတိုင်း Undo လုပ်လို့ရပါတယ်။ Explore ထဲက အရင် “Data quality check” လည်း ရှိနေဆဲပါ။'],
  ['ဒေတာ သန့်ရှင်းရေး (လိုမှသာ)','Data tab ရဲ့ “Clean and prepare” မှာ missing တန်ဖိုး ဖြည့်/ဖယ်၊ ထပ်နေတာဖယ်၊ အတန်းစစ်ထုတ် (filter)၊ outlier ကိုင်တွယ်၊ log သို့မဟုတ် z-score ကော်လံထည့်၊ ဂဏန်းကနေ အုပ်စုခွဲ စတာတွေ လုပ်နိုင်ပါတယ်။ လုပ်သမျှကို log မှာ မှတ်ထားပြီး Reset နှိပ်ရင် မူလဖိုင်အတိုင်း ပြန်ရပါတယ်။'],
  ['Auto report ကို ဖတ်ပါ','အဓိကတွေ့ရှိချက်၊ ဖြန့်ကျက်မှု၊ ဆက်စပ်မှု (correlation)၊ အုပ်စုအကြား ကွာခြားမှု၊ category ဆက်စပ်မှုတွေကို ပြပါတယ်။ ဘယ်နေရာကို ဆက်ကြည့်သင့်လဲ ညွှန်တဲ့မြေပုံလို သဘောထားပါ၊ နောက်ဆုံးအဖြေ မဟုတ်သေးပါဘူး။'],
  ['သီးသန့်မေးခွန်းတစ်ခု မေးပါ','အောက်က ဇယားနဲ့ သင့်လျော်တဲ့ test ကို ရွေးပါ။ ပြီးရင် Hypothesis tests၊ Confidence intervals၊ Regression ကို ဖွင့်ပါ။ ကော်လံပြောင်းတာနဲ့ ရလဒ်က ချက်ချင်း ပြောင်းပါတယ်။'],
  ['ယူဆချက် (assumption) နဲ့ အကျိုးသက်ရောက်မှုအရွယ်အစား စစ်ပါ','ပုံမှန်ဖြန့်ကျက်မှု (normal) စစ်ဖို့ Shapiro–Wilk နဲ့ Q–Q plot၊ ပြန့်ကျဲမှုတူမတူ စစ်ဖို့ Levene ကို သုံးပါ။ မကိုက်ရင် rank-based test ကို သုံးပါ။ p-value တစ်ခုတည်းမဟုတ်ဘဲ effect size နဲ့ confidence interval ကိုပါ ဖော်ပြပါ။'],
  ['လုပ်ငန်းကို သိမ်းပါ','Data tab ကနေ သန့်ပြီးသား CSV ဒေါင်းလုဒ်လုပ်ပါ၊ Auto report ကနေ report ကို HTML ဖိုင်အဖြစ်သိမ်းပါ၊ ဒါမှမဟုတ် အဓိကတွေ့ရှိချက်တွေကို ကူးယူပါ။ တခြားသူ ပြန်လုပ်နိုင်အောင် cleaning log ကိုပါ မှတ်ထားပါ။']
 ],
 helperT:'ဘယ် test ကို သုံးရမလဲ',
 helperIntro:'သင့်မေးခွန်းကို ရှာပြီး ခလုတ်နှိပ်ရင် အကြံပြုထားတဲ့ test ကို သင့်ဒေတာနဲ့ တန်းဖွင့်ပေးပါမယ်။',
 helper:[
  ['ကော်လံတစ်ခုရဲ့ ပျမ်းမျှက သိပြီးသားတန်ဖိုးနဲ့ ကွာသလား','One-sample t-test (ဒေတာ တစ်ဖက်ယိမ်းနေရင် Wilcoxon signed-rank)',['tests','t','t1']],
  ['သီးခြားအုပ်စု ၂ ခုရဲ့ ပျမ်းမျှ ကွာသလား','Two-sample t-test (Welch)။ ဒေတာ ယိမ်းနေရင် ဒါမှမဟုတ် အလွန်နည်းရင် Mann–Whitney',['tests','t','t2']],
  ['လူတစ်စုတည်းကို ၂ ကြိမ်တိုင်းထားတာ (အရင်နဲ့ နောက်)','Paired t-test။ ပြောင်းလဲမှုတွေ ယိမ်းနေရင် Wilcoxon signed-rank',['tests','t','pt']],
  ['အုပ်စု ၃ ခုနဲ့အထက်ရဲ့ ပျမ်းမျှ ကွာသလား','One-way ANOVA နဲ့ Tukey HSD။ ဒေတာယိမ်းရင် Kruskal–Wallis၊ ပြန့်ကျဲမှု စစ်ဖို့ Levene',['tests','t','an']],
  ['ဂဏန်းကော်လံ ၂ ခု ဆက်စပ်သလား','Correlation test (Pearson၊ outlier ရှိရင် Spearman)။ ဆက်စပ်ပုံ ဖော်ပြဖို့ regression',['tests','t','cr']],
  ['Category ကော်လံ ၂ ခု ဆက်စပ်သလား','Chi-square test။ 2×2 ဇယားမှာ အရေအတွက်နည်းရင် Fisher exact',['tests','t','cs']],
  ['အုပ်စု ၂ ခုရဲ့ အောင်မြင်နှုန်း (ရာခိုင်နှုန်း) ကွာသလား','Two-proportion z-test',['tests','t','p2']],
  ['ဒေတာက ပုံမှန်ဖြန့်ကျက်မှု (normal) နီးသလား','Shapiro–Wilk test နဲ့ Q–Q plot ကို တွဲကြည့်ပါ',['tests','t','sw']],
  ['တခြားကော်လံတွေကနေ ဂဏန်းတစ်ခုကို ခန့်မှန်းချင်တယ်','Multiple linear regression',['reg','r','multi']],
  ['Yes/No ရလဒ်ကို ခန့်မှန်းချင်တယ်','Logistic regression',['reg','r','logit']],
  ['လူတစ်စုတည်းကို ၃ ကြိမ်နဲ့အထက် တိုင်းထားတာ','Friedman test (rank အခြေပြု repeated measures)',['tests','t','fr']],
  ['လူတစ်စုတည်းက yes/no ကို ၂ ကြိမ်ဖြေတာ','McNemar’s test',['tests','t','mc']],
  ['အုပ်စုခွဲကော်လံ ၂ ခုစလုံးက ဂဏန်းတစ်ခုကို သက်ရောက်သလား၊ ဆက်စပ်သလား','Two-way ANOVA',['adv','a','tw']],
  ['စစ်တမ်းမေးခွန်းတွေက အကြောင်းအရာတစ်ခုတည်းကို တိုင်းသလား','Cronbach’s alpha',['adv','a','cr']],
  ['ဂဏန်းကော်လံ အရမ်းများပြီး နားမလည်နိုင်ဘူး','Principal component analysis (PCA)',['adv','a','pca']],
  ['အတန်းတွေထဲမှာ သဘာဝအုပ်စုတွေ ရှိသလား','k-means အုပ်စုခွဲခြင်း',['adv','a','km']],
  ['နောက်ထပ်တန်ဖိုးတွေ ဘယ်လိုဖြစ်မလဲ','Exponential smoothing forecast။ trend နဲ့ ရာသီပုံစံကို အရင်ကြည့်ပါ',['adv','a','fc']],
  ['ကျွန်တော့် regression ကို ယုံလို့ရလား','Regression diagnostics: VIF၊ outlier၊ သက်ရောက်မှု၊ residual',['reg','r','diag']],
  ['ကျွန်တော့်ဒေတာမှာ ဘာမှားနေလဲ','EDA အဆင့် ၂ (Quality): ထပ်နေတဲ့အတန်း၊ ဗလာ၊ 999 လို code ထူးဆန်းတာ၊ စာလုံးပေါင်းမှားတာနဲ့ outlier တွေကို တစ်ချက်နှိပ်ပြင်လို့ရပြီး Undo လုပ်လို့ရပါတယ်',['eda','e','quality']],
  ['ဘယ်ကော်လံတွေ အချင်းချင်း ဆက်စပ်လဲ','EDA အဆင့် ၄ (Relationships): ကော်လံအတွဲတိုင်းကို ဂဏန်းနဲ့ category ရောပြီး ၀ ကနေ ၁ အထိ ဆက်စပ်အားပြပါတယ်၊ p-value ကိုလည်း ပြင်ဆင်ပေးထားပါတယ်',['eda','e','rel']],
  ['ကျွန်တော့်ရလဒ်ကော်လံကို ဘာတွေက ရှင်းပြလဲ','EDA အဆင့် ၅ (Target): တခြားကော်လံတိုင်းကို ရလဒ်နဲ့ ဘယ်လောက်ဆက်စပ်လဲ အဆင့်စီပေးပါတယ်',['eda','e','target']],
  ['ကျွန်တော့်ခန့်မှန်းချက် ဘယ်လောက်တိကျလဲ','Confidence intervals: ပျမ်းမျှ၊ ကွာခြားချက်၊ အချိုး၊ median',['ci','c','mc']],
  ['လူဘယ်နှစ်ယောက် လိုမလဲ','ပျမ်းမျှ ၂ ခုအတွက် Power နဲ့ sample size၊ ဒါမှမဟုတ် ပျမ်းမျှ/အချိုးအတွက် sample size',['ci','c','pw']]
 ],
 openBtn:'ဖွင့်မယ်',
 readT:'ရလဒ်ကို ဘယ်လိုဖတ်မလဲ',
 read:[
  ['p-value','ဘာမှမဖြစ်ဘူး (null hypothesis H₀ မှန်တယ်) ဆိုရင် သင့်ဒေတာလို ရလဒ်မျိုး ဘယ်လောက်ဖြစ်ခဲလဲ ဆိုတာကို ပြတာပါ။ p က α (အများအားဖြင့် 0.05) အောက်ငယ်ရင် ကံကောင်းထောက်မမှုသက်သက် မဖြစ်နိုင်ဘူးလို့ ဆိုလိုပါတယ်။ H₀ မှန်နိုင်ခြေ မဟုတ်ပါဘူး၊ ကွာခြားမှု ဘယ်လောက်ကြီးလဲလည်း မပြောပါဘူး။'],
  ['α (significance level)','ကြည့်မလုပ်ခင် ကြိုရွေးထားတဲ့ ဖြတ်မျဉ်းပါ၊ ပုံမှန် 0.05။ p < α ဆိုရင် “Reject H₀” လို့ပြပါတယ်။ မဟုတ်ရင် “Fail to reject H₀” လို့ပြပြီး သက်သေမလုံလောက်သေးဘူးလို့ ဆိုလိုတာပါ၊ ကွာခြားမှု မရှိဘူးလို့ သက်သေပြတာ မဟုတ်ပါဘူး။'],
  ['Effect size','နမူနာအရေအတွက် ဘယ်လောက်ပဲရှိရှိ ကွာခြားမှု သို့မဟုတ် ဆက်စပ်မှု ဘယ်လောက်ကြီးလဲ ဆိုတာပါ။ Cohen’s d: 0.2 သေး၊ 0.5 အလယ်အလတ်၊ 0.8 ကြီး။ η²: 0.01၊ 0.06၊ 0.14။ နမူနာအရမ်းများရင် အရေးမပါတဲ့ ကွာခြားမှုလေးတောင် significant ဖြစ်နိုင်လို့ ဒါကို အမြဲဖတ်ပါ။'],
  ['Confidence interval','အမှန်တကယ်တန်ဖိုး ရှိနိုင်ခြေရှိတဲ့ အပိုင်းအခြားပါ။ 95% interval ဆိုတာ လေ့လာမှုကို အကြိမ်များစွာ ပြန်လုပ်ရင် ဒီလို interval တွေရဲ့ ၉၅% လောက်က အမှန်တန်ဖိုးကို ပါဝင်မယ်လို့ ဆိုလိုပါတယ်။ ကွာခြားချက်ရဲ့ interval ထဲမှာ 0 မပါရင် အဲဒီအဆင့်မှာ ကွာခြားမှုက significant ပါ။'],
  ['ယူဆချက် (Assumptions)','t-test နဲ့ ANOVA က ဒေတာ ပုံမှန်ဖြန့်ကျက်မှုနီး (ဒါမှမဟုတ် n အတော်များ) ဖြစ်ပြီး လေ့လာမှုတွေ တစ်ခုနဲ့တစ်ခု လွတ်လပ်တယ်လို့ ယူဆပါတယ်။ ပြန့်ကျဲမှု မတူရင် Welch နဲ့ Levene က ကူညီပါတယ်။ ယူဆချက်မကိုက်ရင် rank-based test ကို သုံးပါ။'],
  ['Test အများကြီး တပြိုင်နက်လုပ်ခြင်း','Test ၂၀ လုပ်ရင် တစ်ခုလောက်က ကံကြောင့် significant ပေါ်တတ်ပါတယ်။ အုပ်စုများစွာ ယှဉ်ရင် ညှိပြီးသား p-value (Tukey၊ Bonferroni) ကို သုံးပါ။'],
  ['ဆက်စပ်မှုက အကြောင်းအကျိုး မဟုတ်ပါ','အရာနှစ်ခု အတူတူ ပြောင်းလဲတာက တစ်ခုက တစ်ခုကို ဖြစ်စေတယ်လို့ မဆိုလိုပါ။ ကောင်းကောင်းဒီဇိုင်းလုပ်ထားတဲ့ စမ်းသပ်ချက်ကမှ အကြောင်းအကျိုးကို ထောက်ခံနိုင်ပါတယ်။'],
  ['နမူနာ နည်းခြင်း','n နည်းရင် test က တကယ်ရှိတဲ့ ကွာခြားမှုကို မမြင်နိုင်ဘဲ interval က ကျယ်ပါတယ်။ significant မဖြစ်တာက ဒေတာ ပိုလိုတာလည်း ဖြစ်နိုင်ပါတယ်။ အစီအစဉ်ဆွဲဖို့ power calculator ကို သုံးပါ။']
 ],
 tabsT:'Tab တစ်ခုချင်းစီက ဘာလုပ်လဲ',
 tabs:[
  ['Auto report','ဖိုင်တစ်ခုလုံးရဲ့ အနှစ်ချုပ်ကို ချက်ချင်းပြပါတယ်။ အဓိကတွေ့ရှိချက် ကူးယူနိုင်ပြီး report ကို သိမ်းနိုင်ပါတယ်။'],
  ['Data','ဒေတာ ထည့်၊ paste၊ ကော်လံအမျိုးအစားပြင်၊ သန့်ရှင်း၊ ပြောင်း၊ filter လုပ်၊ သိမ်းပါ။'],
 ['EDA','အဆင့် ၆ ခုနဲ့ လမ်းညွှန်ပြီး ဒေတာကို လေ့လာပေးတဲ့ tab: ကော်လံအားလုံး တစ်ချက်တည်းကြည့်ခြင်း (Overview)၊ ပြဿနာစစ်ဆေးမှုနဲ့ တစ်ချက်နှိပ်ပြင်ခြင်း (Quality: ထပ်နေတာ၊ ဗလာ၊ code ထူးဆန်းတာ၊ စာလုံးပေါင်းမှား၊ outlier)၊ ဖြန့်ကျက်ပုံ (Distributions)၊ ကော်လံအတွဲတိုင်းရဲ့ ဆက်စပ်အားကို ၀ ကနေ ၁ အထိ ပြခြင်း (Relationships)၊ ရလဒ်ကော်လံတစ်ခုကို ဘာတွေက ရှင်းပြလဲ (Target)၊ ပြီးရင် Markdown ကူးယူ/HTML သိမ်းလို့ရတဲ့ Findings စာရင်း။'],
  ['Explore','ကော်လံတစ်ခုဖော်ပြချက်၊ အုပ်စုအလိုက်အနှစ်ချုပ်၊ frequency ဇယား၊ crosstab၊ correlation matrix နဲ့ ဒေတာအရည်အသွေးစစ်ချက်။'],
  ['Charts','Histogram၊ box plot၊ scatter၊ bar၊ line၊ interval ပါတဲ့ အုပ်စုပျမ်းမျှ။'],
  ['Probability','Distribution calculator (normal၊ t၊ χ²၊ F၊ exponential၊ uniform၊ binomial၊ Poisson)၊ Bayes၊ ရေတွက်နည်း၊ simulation။'],
  ['Hypothesis tests','Test {NT} မျိုး။ null distribution၊ p-value၊ effect size နဲ့ ရိုးရိုးဖော်ပြချက်ပါပါတယ်။'],
  ['Confidence intervals','ပျမ်းမျှ၊ ကွာခြားချက်၊ အချိုး၊ ပြန့်ကျဲမှု၊ median အတွက် interval နဲ့ sample size၊ power စီစဉ်ခြင်း။'],
  ['Regression','Simple၊ multiple နဲ့ logistic regression၊ ခန့်မှန်းချက်နဲ့ စစ်ဆေးချက်တွေ။'],
 ['Advanced','Two-way ANOVA၊ Cronbach’s alpha၊ PCA၊ k-means အုပ်စုခွဲခြင်းနဲ့ time-series ကိရိယာတွေ (decomposition၊ autocorrelation၊ forecast)။'],
 ['AI assistant','သင့်ကွန်ပျူတာပေါ်မှာ run တဲ့ model နဲ့ ဒေတာနဲ့ ရလဒ်တွေကို ရိုးရိုးစကားနဲ့ ရှင်းပြပေးပါတယ်။ app နဲ့ local model လိုပါတယ်။'],
  ['Physics & Chemistry','ရွေ့လျားမှု၊ ဆားကစ်၊ လှိုင်း၊ ပျက်စီးမှု၊ ဓာတ်ငွေ့၊ ဖြေရည်၊ pH၊ ဓာတ်ပြုနှုန်းနဲ့ မသေချာမှု တွက်စက်တွေ။']
 ],
 glossT:'ဝေါဟာရ ရှင်းလင်းချက်',
 gloss:[
  ['Mean (ပျမ်းမျှ)','ပေါင်းလဒ်ကို အရေအတွက်နဲ့ စားတာ။ ပုံမှန်မဟုတ်တဲ့ အလွန်ကြီး/အလွန်သေးတန်ဖိုးတွေက သက်ရောက်ပါတယ်။'],
  ['Median (အလယ်တန်ဖိုး)','စီထားတဲ့ တန်ဖိုးတွေရဲ့ အလယ်က တန်ဖိုး။ အလွန်ကြီး/သေးတန်ဖိုးတွေ မထိခိုက်ပါ။'],
  ['Standard deviation (SD)','တန်ဖိုးတွေ ပျမ်းမျှနဲ့ ပုံမှန်အားဖြင့် ဘယ်လောက်ဝေးလဲ။ ကြီးလေ ပြန့်ကျဲလေ။'],
  ['Standard error (SE)','နမူနာအလိုက် နမူနာပျမ်းမျှ ဘယ်လောက်ပြောင်းလဲနိုင်လဲ။ SD ကို √n နဲ့စားတာ။'],
  ['Quartile နဲ့ IQR','Q1 နဲ့ Q3 က ဒေတာအလယ် ၅၀% ကို ကန့်သတ်တယ်။ IQR = Q3 − Q1။'],
  ['Skewness','ဖြန့်ကျက်မှု ဘယ်လောက်ယိမ်းလဲ။ 0 က ဘယ်ညာညီ၊ အပေါင်းဆို ညာဘက်အမြီးရှည်။'],
  ['Outlier','ကျန်တန်ဖိုးတွေနဲ့ အလွန်ဝေးတဲ့တန်ဖိုး။ မဖယ်ခင် အမှားလားဆိုတာ စစ်ပါ။'],
  ['Null hypothesis (H₀)','“ဘာမှမဖြစ်ဘူး” ဆိုတဲ့ ဆိုလိုချက်။ test က ဒါကို ဆန့်ကျင်တဲ့ သက်သေ ရှာပါတယ်။'],
  ['Type I နဲ့ II အမှား','Type I: မရှိတဲ့ ကွာခြားမှုကို ရှိတယ်ထင်တာ (နှုန်း α)။ Type II: ရှိတဲ့ကွာခြားမှုကို မမြင်တာ (နှုန်း β)။'],
  ['Power','တကယ်ရှိတဲ့ ကွာခြားမှုကို တွေ့နိုင်ခြေ၊ 1 − β။ ၈၀% နဲ့အထက် ရည်ရွယ်ပါ။'],
  ['Degrees of freedom (df)','ခန့်မှန်းချက်တစ်ခုနောက်က လွတ်လပ်တဲ့ အချက်အလက်ပမာဏ။ များသောအားဖြင့် n ထဲက ခန့်မှန်းထားတဲ့ parameter အရေအတွက် နှုတ်တာ။'],
  ['R²','Regression model က ရလဒ်ရဲ့ ပြောင်းလဲမှုထဲက ရာခိုင်နှုန်း ဘယ်လောက်ကို ရှင်းပြနိုင်လဲ။'],
  ['Odds ratio','Logistic regression မှာ တန်ဖိုး ၁ ယူနစ်တိုးရင် “Yes” ရဲ့ odds က ဘယ်နှစ်ဆ ပြောင်းလဲလဲ။']
 ],
 aiT:'Local AI model နဲ့ တွဲသုံးနည်း (မဖြစ်မနေမလို)',
 ai:[
  ['Model run တဲ့ ဆော့ဖ်ဝဲ ထည့်ပါ','သင့်ကွန်ပျူတာမှာ Ollama (ollama.com) သို့မဟုတ် LM Studio ထည့်ပါ။ AI model ကို သင့်စက်ထဲမှာပဲ run ပေးပြီး ဒေါင်းလုဒ်ပြီးရင် အင်တာနက် မလိုတော့ပါဘူး။'],
  ['Model တစ်ခု ဒေါင်းပါ','ဥပမာ “ollama pull qwen2.5:3b” (2 GB လောက်၊ RAM 8 GB နဲ့ ရပါတယ်) ဒါမှမဟုတ် ပိုကောင်းတဲ့အဖြေအတွက် “qwen2.5:7b”။ LM Studio မှာဆိုရင် Qwen သို့မဟုတ် Gemma model ကို ရှာပြီး load လုပ်ပါ။'],
  ['serve.py နဲ့ Statbook ကို စတင်ပါ','start-windows.bat ကို နှစ်ချက်နှိပ်ပါ (ဒါမှမဟုတ် “python serve.py” run ပါ)။ app ကို ဖွင့်ပေးပြီး သင့် AI server နဲ့ အလိုအလျောက် ချိတ်ပေးပါတယ်။'],
  ['AI assistant tab ကို ဖွင့်ပါ','Find local AI ကို နှိပ်ပြီး မေးခွန်းမေးပါ။ ရလဒ်ကတ်တိုင်းမှာလည်း “Explain with AI” ခလုတ် ပါပါတယ်။'],
  ['ကန့်သတ်ချက် သိထားပါ','တွက်ချက်မှုအားလုံးကို Statbook က လုပ်ပြီး model က ရှင်းပြတာပဲ လုပ်ပါတယ်။ model သေးရင် မှားနိုင်ပါတယ်၊ မြန်မာလိုက အင်္ဂလိပ်လိုထက် အများအားဖြင့် ညံ့ပါတယ်။ အရေးကြီးတဲ့အဖြေတွေကို ပြန်စစ်ပါ။']
 ],
 advT:'အဆင့်မြင့် ကိရိယာတွေ — တစ်ခုချင်းစီ ဘာအတွက်လဲ',
 adv:[
  ['Two-way ANOVA','အုပ်စုခွဲတဲ့ ကော်လံ ၂ ခု (ဥပမာ အစားအစာနဲ့ ကျား/မ) နဲ့ ဂဏန်းရလဒ် ၁ ခု။ အချက်တစ်ခုချင်းစီရဲ့ သက်ရောက်မှုနဲ့ တစ်ခုက တစ်ခုပေါ် မူတည်သလား (interaction) ကို ပြပါတယ်။ အုပ်စုအရွယ်အစား မညီလည်း ရပါတယ်။'],
  ['Cronbach’s alpha','မေးခွန်းအချက်အလက်များစွာက အကြောင်းအရာတစ်ခုတည်းကို တိုင်းနေသလား စစ်ပါတယ်။ alpha နဲ့ confidence interval ပြပြီး ဘယ်အချက်ဖယ်ရင် တက်/ကျမလဲ ပြပါတယ်။'],
  ['PCA','ဂဏန်းကော်လံများစွာကို component အနည်းငယ်အဖြစ် ချုံ့ပေးပါတယ်။ ဘယ်ကော်လံတွေက အချက်အလက်တူလဲ ကြည့်လို့ရပြီး ကော်လံများစွာကို ၂ ဖက်မြင်ပုံနဲ့ ပြလို့ရပါတယ်။ ရမှတ်တွေကို ကော်လံအသစ်အဖြစ် ထည့်နိုင်ပါတယ်။'],
  ['k-means','ဆင်တူတဲ့ အတန်းတွေကို အုပ်စုဖွဲ့ပေးပါတယ်။ elbow ပုံနဲ့ silhouette က k ရွေးဖို့ ကူပါတယ်။ အုပ်စုနံပါတ်ကို ကော်လံအသစ်အဖြစ် ထည့်နိုင်ပါတယ်။'],
  ['Decomposition','time series ကို trend၊ ထပ်ခါထပ်ခါ ဖြစ်တဲ့ ရာသီပုံစံနဲ့ ကျန်ရှိတာ ၃ ပိုင်း ခွဲပေးပါတယ်။'],
  ['Autocorrelation','တန်ဖိုးတစ်ခုချင်းစီက အရင်တန်ဖိုးတွေပေါ် မူတည်သလား ပြပါတယ်။ Ljung–Box test က series က ဆူညံသံသက်သက်လားဆိုတာ မေးပါတယ်။'],
  ['Forecast','exponential smoothing (level၊ trend၊ season) နဲ့ prediction interval။ နောက်ဆုံးအချက်အလက်အနည်းငယ်ကို ချန်ထားပြီး ခန့်မှန်းချက်က တကယ်ဘယ်လောက်မှန်မလဲ စစ်ကြည့်နိုင်ပါတယ်။'],
  ['Friedman နဲ့ McNemar (Hypothesis tests ထဲ)','Friedman: လူတစ်စုတည်းကို အခြေအနေ ၃ ခုနဲ့အထက်မှာ တိုင်းတာတာ။ McNemar: လူတစ်စုတည်းက yes/no ကို ၂ ကြိမ်ဖြေတာ။'],
  ['Regression diagnostics (Regression ထဲ)','linear model အတွက် VIF၊ outlier၊ သက်ရောက်မှုကြီးတဲ့ အတန်း၊ residual ပုံမှန်ဖြစ်မှု၊ ပြန့်ကျဲမှု တသမတ်တည်းဖြစ်မှုနဲ့ လွတ်လပ်မှုကို စစ်ပါတယ်။']
 ],
 dtT:'ဒေတာက ရှုပ်နေရင်',
 dt:[
  ['ဖိုင်အမျိုးအစား','CSV၊ TSV၊ semicolon သို့ pipe ခြားဖိုင်၊ space နဲ့ တန်းထားတဲ့ စာသား၊ JSON (record စာရင်း)၊ Excel နဲ့ paste လုပ်ထားတဲ့ စာသား။ Windows အဟောင်း encoding နဲ့ UTF-16 ဖိုင်တွေကို အလိုအလျောက် သိပါတယ်။ မြန်မာ၊ အာရဗီနဲ့ full-width ဂဏန်းတွေကိုလည်း ဂဏန်းအဖြစ် ဖတ်ပါတယ်။'],
  ['Header မရှိ၊ ခေါင်းစဉ်ကပ်နေရင်','ပထမအတန်းက ဂဏန်းချည်းဆိုရင် data အဖြစ် ယူပါတယ်။ header အပေါ်မှာ ခေါင်းစဉ်ရှိရင် Data → “Use a lower row as the column names” သုံးပါ။'],
  ['Wide ကနေ long ပြောင်း','week1၊ week2၊ week3 လို ကော်လံတွေကို Data → “Stack columns into long format” နဲ့ value ကော်လံတစ်ခုတည်းအဖြစ် ထပ်ပေါင်းနိုင်ပါတယ်။'],
  ['ရက်စွဲ','Data → “Extract date parts” က နှစ်၊ လ၊ ရက်သတ္တပတ်နဲ့ စတင်ချိန်ကစပြီး ရက်အရေအတွက် ကော်လံတွေ ဖန်တီးပေးပါတယ်။ time-series ကိရိယာသုံးမယ်ဆိုရင် ရက်စွဲအလိုက် အတန်းကို အရင်စီပါ။'],
  ['Undo နဲ့ project','သန့်ရှင်းရေးအဆင့်တိုင်းကို undo လုပ်နိုင်ပါတယ်။ Data tab ထဲက “Save project” က ဒေတာ၊ သန့်ရှင်းရေး log နဲ့ ကိရိယာ setting တွေကို .statbook.json ဖိုင်တစ်ခုတည်းမှာ သိမ်းပါတယ်။ နောက်မှ စာမျက်နှာပေါ်ကို ဖိုင်ချပြီး ပြန်ဖွင့်နိုင်ပါတယ်။'],
  ['sheet များတဲ့ Excel','ဘယ် sheet ကို ဖွင့်မလဲ ရွေးခိုင်းပါတယ်။ နောက်မှ Data tab ထဲမှာ sheet ပြောင်းနိုင်ပါတယ်။'],
  ['ဖိုင်ကြီးတွေ','၆၀ MB လောက်အထိ ဖွင့်လို့ရပါတယ်။ အတန်းတချို့ကို ကျပန်းယူရင် (Data) ဖုန်းပေါ်မှာ မြန်နေစေပါတယ်။']
 ],
 edaT:'EDA အဆင့် ၆ ခု',
 eda:[
  ['၁ Overview','အတန်း၊ ကော်လံ၊ ဗလာအကွက်၊ ထပ်နေတာတွေနဲ့ တစ်ကြောင်းအကျဉ်း ဆုံးဖြတ်ချက်။ ကော်လံတိုင်းအတွက် ဇယား - အမျိုးအစား၊ ဗလာအရေအတွက်၊ ကွဲပြားတဲ့တန်ဖိုး၊ ပျမ်းမျှ သို့ အများဆုံးတန်ဖိုး၊ အကွာအဝေး၊ histogram အသေးနဲ့ သတိပေးအမှတ်တွေ။ ရှုပ်ထွေးတဲ့ကော်လံကို အရင်တွေ့အောင် စီကြည့်နိုင်ပါတယ်။'],
  ['၂ Quality','Rows၊ Missing data၊ Column types and codes၊ Categories၊ Outliers and shape၊ Redundancy အုပ်စုလိုက် စစ်ဆေးစာရင်း။ တစ်ခုချင်းစီက ဘာကြောင့်အရေးကြီးလဲ ပြောပြီး ပြင်ဖို့ ခလုတ်ပေးပါတယ်။ ဗလာတွေ ဘယ်မှာရှိလဲ ပြတဲ့မြေပုံ၊ ဗလာဖြစ်တာက တခြားကော်လံပေါ် မူတည်သလား စစ်တာ၊ အလွန်ကွာတဲ့အတန်းတွေ စာရင်းပြတဲ့ outlier explorer လည်း ပါပါတယ်။'],
  ['၃ Distributions','ကော်လံတိုင်းအတွက် ပုံ။ ဂဏန်းသီးသန့်၊ category သီးသန့်၊ သတိပေးထားတဲ့ကော်လံသီးသန့် စစ်ထုတ်နိုင်ပြီး ဂဏန်းတိုင်းကို အုပ်စုအလိုက် ခွဲပြီး ယှဉ်ကြည့်နိုင်ပါတယ်။ ဂဏန်းတစ်ခုချင်းစီအတွက် Shapiro–Wilk၊ ယိမ်းမှု၊ အမြီးနဲ့ နှစ်ခုံးဖြစ်နိုင်ခြေကို ပြပါတယ်။'],
  ['၄ Relationships','ကော်လံအမျိုးအစားမရွေး အတွဲတိုင်းအတွက် ၀ ကနေ ၁ အထိ ဆက်စပ်အားတစ်ခုစီပြတဲ့ matrix။ ဂဏန်း ၂ ခုက Spearman ρ (ကွေးနေတဲ့ပုံစံ စစ်ချက်ပါ)၊ ဂဏန်းနဲ့အုပ်စုက η၊ category ၂ ခုက Cramér’s V။ စစ်တဲ့အတွဲအရေအတွက်အတွက် p-value ကို ညှိထားပါတယ် (Benjamini–Hochberg၊ q လို့ပြပါတယ်)။ အတွဲတစ်ခုကိုနှိပ်ရင် ပုံ၊ ဂဏန်းနဲ့ ရှင်းလင်းချက်ပြပါတယ်။'],
  ['၅ Target','သင်စိတ်ဝင်စားတဲ့ ကော်လံကို ရွေးပါ။ တခြားကော်လံတိုင်းကို ဆက်စပ်အားအလိုက် p နဲ့ q နဲ့အတူ အဆင့်စီပေးပါတယ်။ ခလုတ်တစ်ခုနှိပ်ရင် အားအကောင်းဆုံး ဂဏန်းကော်လံတွေနဲ့ regression ကို ဖွင့်ပေးပါတယ်။'],
  ['၆ Findings','ဒီထိတွေ့ရှိချက်အားလုံးကို စာကြောင်းအလွယ်နဲ့ ပြပါတယ်။ မလိုတာကို အမှန်ခြစ်ဖြုတ်၊ မှတ်စုထည့်ပြီး Markdown ကူးယူ သို့ .md/.html သိမ်းပါ။ cleaning အဆင့်တွေလည်း report ထဲပါပါတယ်။'],
  ['ပြင်ခြင်းနဲ့ Undo','ပြင်တာတွေက ကူးထားတဲ့ဒေတာပေါ်မှာပဲ လုပ်ပြီး cleaning log နဲ့ report ထဲဝင်ပါတယ်။ tab အောက်ဆုံးက “Undo last fix” က တစ်ဆင့်ချင်း ပြန်ဆုတ်ပါတယ်။ Data tab ရဲ့ “Reset to original” က ဖိုင်မူရင်းကို ပြန်ပေးပါတယ်။'],
  ['Cleaning အဆင့်သစ်များ (Data tab)','ဗလာများတဲ့အတန်းဖယ်၊ စာသားကော်လံကို ဂဏန်းပြောင်း၊ 999 လို code ကို ဗလာအဖြစ်သတ်မှတ်၊ စာလုံးပေါင်းကွဲတာတွေ ပေါင်း၊ တန်ဖိုးတစ်ခုကို တခြားတန်ဖိုးနဲ့ အစားထိုး။']
 ],
 limitsT:'သိထားသင့်တာတွေ',
 limits:[
  'ကိရိယာအများစုက အတန်းတစ်တန်းစီကို လွတ်လပ်တဲ့ လေ့လာချက်လို့ ယူဆပါတယ်။ Friedman၊ McNemar၊ Cronbach’s alpha နဲ့ time-series ကိရိယာတွေက ထပ်တိုင်းတာ/အစီအစဉ်ရှိတဲ့ ဒေတာတချို့ကို ကိုင်တွယ်နိုင်ပေမယ့် mixed-effects model မပါပါ။',
  'Missing တန်ဖိုးတွေကို test တစ်ခုချင်းစီမှာ ကျော်ပါတယ်။ သန့်ရှင်းရေးက ရလဒ်ကို ပြောင်းစေနိုင်လို့ log ကို သိမ်းထားပါ။',
  'Excel ဖိုင်ကို sheet တစ်ခုချင်း (သင်ရွေး) ဖတ်ပါတယ်။ ရက်စွဲတွေကို Data → Extract date parts နဲ့ ပြောင်းတာ အကောင်းဆုံးပါ။',
  'အတန်းရာထောင်ပေါင်းများစွာရှိတဲ့ ဖိုင်ကြီးတွေက ဖုန်းပေါ်မှာ နှေးနိုင်ပါတယ်။',
  'ဒါက သင်ယူရေးနဲ့ အမြန်ခွဲခြမ်းစိတ်ဖြာရေး ကိရိယာပါ။ ဆေးဘက်ဆိုင်ရာ၊ ဥပဒေရေးရာ၊ ထုတ်ဝေမည့်သုတေသန ဆုံးဖြတ်ချက်တွေအတွက် ဆော့ဖ်ဝဲလ်ပညာရှင် (သို့) စာရင်းအင်းပညာရှင်နဲ့ အတည်ပြုပါ။'
 ]}
};
let GLANG='en';try{const q=localStorage.getItem('sb-lang');if(q==='my'||q==='en')GLANG=q;}catch(e){}
function goSpec(tab,pre,id){if(tab==='eda'){EDA_ST.stage=id;showTab('eda',true);if(EDA_M)edaRender();return;}showTab(tab,true);const sel=$('#'+pre+'sel');if(sel){sel.value=id;sel.dispatchEvent(new Event('change',{bubbles:true}));}}
BUILD.guide=function(){
  const g=GUIDE[GLANG],pn=$('#p-guide');const NT=String(TESTS.length);pn.classList.toggle('my',GLANG==='my');
  pn.innerHTML=`<div class="ph"><h2>${g.title}</h2><p>${g.intro}</p></div>
  <div class="lang" role="group" aria-label="Language"><button class="btn${GLANG==='en'?' primary':''}" data-lang="en" type="button">English</button><button class="btn${GLANG==='my'?' primary':''}" data-lang="my" type="button">မြန်မာ</button></div>
  <section class="card"><h3>${g.startT}</h3><ol class="steps" style="margin-top:12px">${g.start.map(s=>`<li><b>${s[0]}</b><br>${s[1]}</li>`).join('')}</ol></section>
  <section class="card"><h3>${g.helperT}</h3><p class="muted" style="margin:4px 0 6px">${g.helperIntro}</p>${g.helper.map((h,i)=>`<div class="dec-row"><div class="dg">${h[0]}</div><div class="dt">${h[1]}</div><button class="btn" data-go="${i}" type="button">${g.openBtn}</button></div>`).join('')}</section>
  <section class="card"><h3>${g.readT}</h3><div class="kv" style="margin-top:8px">${g.read.map(r=>`<div>${r[0]}</div><div>${r[1]}</div>`).join('')}</div></section>
  <section class="card"><h3>${g.tabsT}</h3><div class="kv" style="margin-top:8px">${g.tabs.map(r=>`<div>${r[0]}</div><div>${r[1].replace('{NT}',NT)}</div>`).join('')}</div></section>
  <section class="card"><h3>${g.glossT}</h3><div class="kv" style="margin-top:8px">${g.gloss.map(r=>`<div>${r[0]}</div><div>${r[1]}</div>`).join('')}</div></section>
  <section class="card"><h3>${g.aiT}</h3><ol class="steps" style="margin-top:12px">${g.ai.map(s=>`<li><b>${s[0]}</b><br>${s[1]}</li>`).join('')}</ol></section>
  <section class="card"><h3>${g.edaT}</h3><div class="kv" style="margin-top:8px">${g.eda.map(r=>`<div>${r[0]}</div><div>${r[1]}</div>`).join('')}</div></section>
  <section class="card"><h3>${g.advT}</h3><div class="kv" style="margin-top:8px">${g.adv.map(r=>`<div>${r[0]}</div><div>${r[1]}</div>`).join('')}</div></section>
  <section class="card"><h3>${g.dtT}</h3><div class="kv" style="margin-top:8px">${g.dt.map(r=>`<div>${r[0]}</div><div>${r[1]}</div>`).join('')}</div></section>
  <section class="card"><h3>${g.limitsT}</h3><ul class="findings" style="margin-top:10px">${g.limits.map(l=>`<li>${l}</li>`).join('')}</ul></section>`;
  pn.onclick=e=>{
    const b=e.target.closest('button');if(!b)return;
    if(b.dataset.lang){GLANG=b.dataset.lang;try{localStorage.setItem('sb-lang',GLANG);}catch(x){}BUILD.guide();}
    else if(b.dataset.go!==undefined){const h=GUIDE[GLANG].helper[+b.dataset.go];goSpec(...h[2]);}
  };
};

