/** Map configured UI aliases to dictionary files. Unrecognised locales use English. */
export function fontLocales(lang = "en"): string[] {
	const [language, region] = lang.toLowerCase().replace("-", "_").split("_");
	const name =
		language === "zh" ? (region === "tw" ? "zh_TW" : "zh_CN") : language;
	return ["es", "id", "ja", "ko", "th", "tr", "vi", "zh_CN", "zh_TW"].includes(
		name,
	)
		? [name, "en"]
		: ["en"];
}
