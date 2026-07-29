import { createContext, useState } from "react";

const YearContext = createContext();

export const YearProvider = ({ children }) => {
  // Par défaut : L'année actuelle (ex: 2026)
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());

  return (
    <YearContext.Provider value={{ selectedYear, setSelectedYear }}>
      {children}
    </YearContext.Provider>
  );
};

export default YearContext;
