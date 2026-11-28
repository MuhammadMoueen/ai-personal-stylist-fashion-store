import { useContext } from "react";
import { ShopStateContext } from "./ShopStateContext.js";

export function useShopState() {
  const context = useContext(ShopStateContext);

  if (!context) {
    throw new Error("useShopState must be used within ShopStateProvider.");
  }

  return context;
}
