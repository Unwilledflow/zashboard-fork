import { LANG } from '@/constant'
import { language } from '@/store/settings'
import { watch } from 'vue'
import { createI18n } from 'vue-i18n'
import en from './en'
import ru from './ru'
import zh from './zh'
import zhTW from './zh-tw'

const LANG_TO_HTML_LANG: Record<string, string> = {
  [LANG.EN_US]: 'en',
  [LANG.ZH_CN]: 'zh-CN',
  [LANG.ZH_TW]: 'zh-TW',
  [LANG.RU_RU]: 'ru',
}

export const i18n = createI18n({
  legacy: false,
  locale: language.value,
  fallbackLocale: LANG.EN_US,
  messages: {
    [LANG.EN_US]: en,
    [LANG.ZH_CN]: zh,
    [LANG.ZH_TW]: zhTW,
    [LANG.RU_RU]: ru,
  },
})

const syncHtmlLang = (locale: string) => {
  document.documentElement.lang = LANG_TO_HTML_LANG[locale] || 'en'
}

syncHtmlLang(language.value)
watch(language, syncHtmlLang)
