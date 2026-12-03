import { getLocales } from "expo-localization";
import { I18n } from "i18n-js";
import common from "@/i18n/screens/common";
import home from "@/i18n/screens/home";
import map from "@/i18n/screens/map";
import friends from "@/i18n/screens/friends";
import browse from "@/i18n/screens/browse";
import filters from "@/i18n/screens/filters";
import login from "@/i18n/screens/login";
import settings from "@/i18n/screens/settings";
import profile from "@/i18n/screens/profile";
import eventDetail from "@/i18n/screens/eventDetail";

const screens = { common, home, map, friends, browse, filters, login, settings, profile, eventDetail };

const translations = { nl: {}, fr: {}, en: {} };
for (const [name, texts] of Object.entries(screens)) {
	for (const language of Object.keys(translations)) {
		translations[language][name] = texts[language];
	}
}

const i18n = new I18n(translations);
const deviceLanguage = getLocales()[0]?.languageCode;

i18n.locale = deviceLanguage in translations ? deviceLanguage : "nl";
i18n.defaultLocale = "nl";
i18n.enableFallback = true;

export default i18n;
export const t = (key, options) => i18n.t(key, options);
