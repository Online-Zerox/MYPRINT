"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

const LANGUAGE_KEY = "marketplace-language";
const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState("en");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(LANGUAGE_KEY);
      if (saved === "en" || saved === "ta") setLanguageState(saved);
    } catch (error) {
      console.warn("Language preference could not be restored:", error);
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = language;
    try {
      localStorage.setItem(LANGUAGE_KEY, language);
    } catch (error) {
      console.warn("Language preference could not be saved:", error);
    }
  }, [language]);

  const setLanguage = useCallback((next) => {
    if (next === "en" || next === "ta") setLanguageState(next);
  }, []);
  const value = useMemo(() => ({ language, setLanguage }), [language, setLanguage]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error("useLanguage must be used within a LanguageProvider.");
  return context;
}
