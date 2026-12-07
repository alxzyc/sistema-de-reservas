export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      closed_days: {
        Row: {
          day: string
          reason: string
        }
        ComputedFields: never
        Insert: {
          day: string
          reason?: string
        }
        Update: {
          day?: string
          reason?: string
        }
        Relationships: []
      }
      reservations: {
        Row: {
          blocked_until: string
          code: string
          created_at: string
          email: string
          ends_at: string
          id: string
          manage_token: string
          name: string
          notes: string
          party_size: number
          phone: string
          starts_at: string
          status: Database["public"]["Enums"]["reservation_status"]
          table_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          blocked_until: string
          code: string
          created_at?: string
          email: string
          ends_at: string
          id?: string
          manage_token?: string
          name: string
          notes?: string
          party_size: number
          phone: string
          starts_at: string
          status?: Database["public"]["Enums"]["reservation_status"]
          table_id: string
          updated_at?: string
        }
        Update: {
          blocked_until?: string
          code?: string
          created_at?: string
          email?: string
          ends_at?: string
          id?: string
          manage_token?: string
          name?: string
          notes?: string
          party_size?: number
          phone?: string
          starts_at?: string
          status?: Database["public"]["Enums"]["reservation_status"]
          table_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "reservations_table_id_fkey"
            columns: ["table_id"]
            isOneToOne: false
            referencedRelation: "restaurant_tables"
            referencedColumns: ["id"]
          },
        ]
      }
      restaurant_tables: {
        Row: {
          active: boolean
          area: string
          capacity: number
          created_at: string
          id: string
          number: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          area?: string
          capacity: number
          created_at?: string
          id?: string
          number: number
        }
        Update: {
          active?: boolean
          area?: string
          capacity?: number
          created_at?: string
          id?: string
          number?: number
        }
        Relationships: []
      }
      settings: {
        Row: {
          address: string
          buffer_min: number
          duration_min: number
          id: number
          max_advance_days: number
          max_party: number
          min_advance_min: number
          opening_hours: NonNullable<Json>
          phone: string
          restaurant_name: string
          slot_interval_min: number
          timezone: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address?: string
          buffer_min?: number
          duration_min?: number
          id?: number
          max_advance_days?: number
          max_party?: number
          min_advance_min?: number
          opening_hours?: NonNullable<Json>
          phone?: string
          restaurant_name?: string
          slot_interval_min?: number
          timezone?: string
          updated_at?: string
        }
        Update: {
          address?: string
          buffer_min?: number
          duration_min?: number
          id?: number
          max_advance_days?: number
          max_party?: number
          min_advance_min?: number
          opening_hours?: NonNullable<Json>
          phone?: string
          restaurant_name?: string
          slot_interval_min?: number
          timezone?: string
          updated_at?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      _check_slot: {
        Args: { p_enforce_advance: boolean; p_party: number; p_start: string }
        Returns: string
      }
      _find_table: {
        Args: {
          p_block_end: string
          p_exclude: string
          p_party: number
          p_start: string
        }
        Returns: string
      }
      admin_reschedule: {
        Args: { p_id: string; p_party: number; p_starts_at: string }
        Returns: undefined
      }
      cancel_reservation_by_token: {
        Args: { p_token: string }
        Returns: undefined
      }
      create_reservation: {
        Args: {
          p_email: string
          p_name: string
          p_notes: string
          p_party: number
          p_phone: string
          p_starts_at: string
        }
        Returns: Json
      }
      get_available_slots: {
        Args: { p_date: string; p_party: number }
        Returns: string[]
      }
      get_reservation_by_token: { Args: { p_token: string }; Returns: Json }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      reschedule_reservation_by_token: {
        Args: { p_party: number; p_starts_at: string; p_token: string }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "admin" | "user"
      reservation_status:
        | "pendente"
        | "confirmada"
        | "cancelada"
        | "concluida"
        | "no_show"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "user"],
      reservation_status: [
        "pendente",
        "confirmada",
        "cancelada",
        "concluida",
        "no_show",
      ],
    },
  },
} as const
