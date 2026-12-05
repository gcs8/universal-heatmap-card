function withLocale<T>(locale: string | undefined, create: (language?: string) => T): T {
  const language = locale?.replaceAll("_", "-") || undefined;
  try {
    return create(language);
  } catch (error) {
    if (!(error instanceof RangeError) || language === undefined) {
      throw error;
    }
    return create();
  }
}

export function numberFormat(locale: string | undefined, options: Intl.NumberFormatOptions): Intl.NumberFormat {
  return withLocale(locale, (language) => new Intl.NumberFormat(language, options));
}

export function dateTimeFormat(locale: string | undefined, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  return withLocale(locale, (language) => new Intl.DateTimeFormat(language, options));
}
