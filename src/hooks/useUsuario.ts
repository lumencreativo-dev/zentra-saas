// ─────────────────────────────────────────────────────────────
// src/hooks/useUsuario.ts — Hook para obtener el perfil activo
// ─────────────────────────────────────────────────────────────
"use client";

import { useState, useEffect, useCallback } from "react";
import { supabase, isSupabaseConfigured } from "@/lib/supabase/client";
import { ROLES_PREDETERMINADOS, RolDef } from "@/lib/permissions";
import { isDemoMode } from "@/lib/demoData";

export interface PerfilUsuario {
  id: string;
  empresa_id?: string;
  email: string;
  nombre: string;
  cedula?: string;
  telefono?: string;
  direccion?: string;
  avatar_url?: string;
  username?: string;
  rol_id: string;
  estado: string;
  permisos_custom?: string[];
  roles?: {
    id: string;
    nombre: string;
    color: string;
    permisos: string[];
  };
}

export function useUsuario() {
  const [usuarioReal, setUsuarioReal] = useState<PerfilUsuario | null>(null);
  const [rolSimulado, setRolSimuladoState] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    try {
      const guardado = sessionStorage.getItem("ts_simulador_rol");
      if (guardado) setRolSimuladoState(guardado);
    } catch {
      // Ignorar en SSR
    }

    const handleSimuladorChange = (e: Event) => {
      const customEvent = e as CustomEvent<string | null>;
      setRolSimuladoState(customEvent.detail || null);
    };

    window.addEventListener("ts_simulador_rol_change", handleSimuladorChange);
    return () => {
      window.removeEventListener("ts_simulador_rol_change", handleSimuladorChange);
    };
  }, []);

  const setRolSimulado = useCallback((nuevoRol: string | null) => {
    try {
      if (nuevoRol) {
        sessionStorage.setItem("ts_simulador_rol", nuevoRol);
      } else {
        sessionStorage.removeItem("ts_simulador_rol");
      }
    } catch {
      // Ignorar
    }
    setRolSimuladoState(nuevoRol);
    window.dispatchEvent(new CustomEvent("ts_simulador_rol_change", { detail: nuevoRol }));
  }, []);

  const cargarPerfil = async () => {
    if (isDemoMode()) {
      setUsuarioReal({
        id: "demo-user-001",
        empresa_id: "demo-empresa-001",
        email: "carlos@ferreteriaelprogreso.com",
        username: "carlos.mendoza",
        nombre: "Carlos Mendoza (Demo)",
        rol_id: "admin",
        estado: "activo",
        roles: {
          id: "admin",
          nombre: "Super Admin (Gerencia)",
          color: "#2563eb",
          permisos: ["*"],
        },
      });
      setLoading(false);
      return;
    }

    if (!isSupabaseConfigured) {
      setUsuarioReal(null);
      setLoading(false);
      return;
    }

    try {
      const { data: { session } } = await supabase.auth.getSession();
      const user = session?.user;

      if (user) {
        const { data: perfil } = await supabase
          .from("perfiles")
          .select("*, roles(*)")
          .eq("id", user.id)
          .maybeSingle();

        if (perfil) {
          const permisosBase = perfil.roles?.permisos || [];
          const permisosCustom = perfil.permisos_custom || [];
          const permisosFinales = Array.from(new Set([...permisosBase, ...permisosCustom]));

          setUsuarioReal({
            ...perfil,
            roles: perfil.roles
              ? {
                  ...perfil.roles,
                  permisos: permisosFinales,
                }
              : undefined,
          });
        } else {
          setUsuarioReal({
            id: user.id,
            email: user.email || "",
            username: user.user_metadata?.username || user.email?.split("@")[0] || "usuario",
            nombre: user.user_metadata?.nombre || user.email?.split("@")[0] || "Usuario",
            rol_id: user.user_metadata?.rol_id || "vendedor",
            estado: "activo",
            roles: {
              id: "vendedor",
              nombre: "Asesor Comercial",
              color: "#059669",
              permisos: ["ventas.cotizar", "ventas.crm", "ventas.clientes", "inventario.ver"],
            },
          });
        }
      } else {
        setUsuarioReal(null);
      }
    } catch (err) {
      console.error("Error cargando perfil de usuario:", err);
      setUsuarioReal(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarPerfil();
    if (!isSupabaseConfigured) return;

    const { data: { subscription } } = supabase.auth.onAuthStateChange(() => {
      cargarPerfil();
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const esSuperAdminReal =
    usuarioReal?.rol_id === "admin" || (usuarioReal?.roles?.permisos || []).includes("*");

  let usuarioEfectivo: PerfilUsuario | null = usuarioReal;

  if (usuarioReal && esSuperAdminReal && rolSimulado) {
    const rolObj: RolDef | undefined = ROLES_PREDETERMINADOS.find((r) => r.id === rolSimulado);
    if (rolObj) {
      usuarioEfectivo = {
        ...usuarioReal,
        rol_id: rolObj.id,
        roles: {
          id: rolObj.id,
          nombre: rolObj.nombre,
          color: rolObj.color,
          permisos: rolObj.permisos,
        },
      };
    }
  }

  return {
    usuario: usuarioEfectivo,
    usuarioReal,
    rolSimulado,
    setRolSimulado,
    esSimulando: Boolean(esSuperAdminReal && rolSimulado),
    loading,
    recargar: cargarPerfil,
    refetch: cargarPerfil,
  };
}
