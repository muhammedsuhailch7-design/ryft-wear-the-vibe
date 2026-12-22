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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      addresses: {
        Row: {
          created_at: string
          data: NonNullable<Json>
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data: NonNullable<Json>
          id?: string
          user_id: string
        }
        Update: {
          created_at?: string
          data?: NonNullable<Json>
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "addresses_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      catalog: {
        Row: {
          colors: string[]
          id: string
          name: string
          price: number
          published: boolean
          sizes: string[]
          stock: number
        }
        ComputedFields: never
        Insert: {
          colors: string[]
          id: string
          name: string
          price: number
          published?: boolean
          sizes?: string[]
          stock?: number
        }
        Update: {
          colors?: string[]
          id?: string
          name?: string
          price?: number
          published?: boolean
          sizes?: string[]
          stock?: number
        }
        Relationships: []
      }
      product_details: {
        Row: {
          data: Json
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          data?: Json
          id: string
          updated_at?: string
        }
        Update: {
          data?: Json
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      site_settings: {
        Row: {
          key: string
          updated_at: string
          value: Json
        }
        ComputedFields: never
        Insert: {
          key: string
          updated_at?: string
          value?: Json
        }
        Update: {
          key?: string
          updated_at?: string
          value?: Json
        }
        Relationships: []
      }
      coupons: {
        Row: {
          active: boolean
          code: string
          expires_at: string | null
          label: string
          min_order: number
          type: string
          value: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          code: string
          expires_at?: string | null
          label?: string
          min_order?: number
          type: string
          value: number
        }
        Update: {
          active?: boolean
          code?: string
          expires_at?: string | null
          label?: string
          min_order?: number
          type?: string
          value?: number
        }
        Relationships: []
      }
      newsletter_subscribers: {
        Row: {
          created_at: string
          email: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
        }
        Update: {
          created_at?: string
          email?: string
        }
        Relationships: []
      }
      orders: {
        Row: {
          created_at: string
          data: NonNullable<Json>
          id: string
          payment_creation_token: string | null
          payment_creation_until: string | null
          razorpay_order_id: string | null
          request_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data: NonNullable<Json>
          id?: string
          payment_creation_token?: string | null
          payment_creation_until?: string | null
          razorpay_order_id?: string | null
          request_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          data?: NonNullable<Json>
          id?: string
          payment_creation_token?: string | null
          payment_creation_until?: string | null
          razorpay_order_id?: string | null
          request_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "orders_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar: string | null
          created_at: string
          favorites: string[]
          id: string
          name: string
          phone: string
          username: string | null
        }
        ComputedFields: never
        Insert: {
          avatar?: string | null
          created_at?: string
          favorites?: string[]
          id: string
          name?: string
          phone?: string
          username?: string | null
        }
        Update: {
          avatar?: string | null
          created_at?: string
          favorites?: string[]
          id?: string
          name?: string
          phone?: string
          username?: string | null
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
      admin_add_order_refund: {
        Args: { p_amount: number; p_method: string; p_note?: string; p_order: string; p_reference?: string }
        Returns: Json
      }
      admin_add_order_return: {
        Args: { p_items: Json; p_note?: string; p_order: string; p_reason: string; p_restock?: boolean; p_status: string }
        Returns: Json
      }
      admin_list_reviews: {
        Args: { p_limit?: number; p_offset?: number; p_product?: string }
        Returns: Json
      }
      admin_set_review: {
        Args: { p_hidden: boolean; p_id: string; p_pinned: boolean }
        Returns: Json
      }
      my_product_review: {
        Args: { p_product: string }
        Returns: Json
      }
      product_rating_summaries: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      product_reviews: {
        Args: { p_limit?: number; p_offset?: number; p_product: string; p_rating?: number; p_sort?: string }
        Returns: Json
      }
      submit_product_review: {
        Args: { p_body?: string; p_product: string; p_rating: number; p_title?: string }
        Returns: Json
      }
      admin_sales_report: {
        Args: {
          p_coupon?: string
          p_delivery?: string
          p_from?: string
          p_include_test?: boolean
          p_limit?: number
          p_offset?: number
          p_payment?: string
          p_payment_status?: string
          p_search?: string
          p_status?: string
          p_to?: string
        }
        Returns: Json
      }
      admin_set_return_status: {
        Args: { p_order: string; p_restock?: boolean; p_return_id: string; p_status: string }
        Returns: Json
      }
      attach_razorpay_order: {
        Args: { order_id: string; provider_id: string; token: string }
        Returns: boolean
      }
      claim_razorpay_creation: {
        Args: { order_id: string; token: string }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      mark_razorpay_paid: {
        Args: {
          is_test: boolean
          order_id: string
          paid_paise: number
          provider_id: string
        }
        Returns: boolean
      }
      prepare_razorpay_order: {
        Args: {
          coupon_code?: string
          delivery_method: string
          lines: Json
          request_id: string
          shipping_address: Json
        }
        Returns: Json
      }
      submit_cod_order: {
        Args: {
          coupon_code?: string
          delivery_method: string
          lines: Json
          request_id: string
          shipping_address: Json
        }
        Returns: Json
      }
      subscribe_newsletter: {
        Args: { subscriber_email: string }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "admin" | "customer"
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
      app_role: ["admin", "customer"],
    },
  },
} as const
