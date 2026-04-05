import React, { createContext, useContext, useState, useEffect } from "react";
import { useAppConfig } from "./AppConfigContext";

export interface Category {
  id: string;
  name: string;
}

interface CategoriesContextType {
  categories: Category[];
  addCategory: (name: string) => Category;
  setCategories: React.Dispatch<React.SetStateAction<Category[]>>;
}

const CategoriesContext = createContext<CategoriesContextType | null>(null);

export function CategoriesProvider({ children }: { children: React.ReactNode }) {
  const { categories: initialFromApi } = useAppConfig();
  const [categories, setCategories] = useState<Category[]>([]);

  useEffect(() => {
    setCategories(initialFromApi.map((c) => ({ id: c.id, name: c.name })));
  }, [initialFromApi]);

  const addCategory = (name: string): Category => {
    const trimmed = name.trim();
    if (!trimmed) throw new Error("Category name is required");
    const existing = categories.find((c) => c.name.toLowerCase() === trimmed.toLowerCase());
    if (existing) return existing;
    const id = `cat-${Date.now()}`;
    const newCat: Category = { id, name: trimmed };
    setCategories((prev) => [...prev, newCat]);
    return newCat;
  };

  return (
    <CategoriesContext.Provider value={{ categories, addCategory, setCategories }}>
      {children}
    </CategoriesContext.Provider>
  );
}

export function useCategories() {
  const ctx = useContext(CategoriesContext);
  if (!ctx) throw new Error("useCategories must be used within CategoriesProvider");
  return ctx;
}
