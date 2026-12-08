"use client";

import { createContext, useContext } from "react";
import type { Role } from "@/lib/auth";

const RoleContext = createContext<Role>("customer");

export const RoleProvider = RoleContext.Provider;
export const useRole = () => useContext(RoleContext);
