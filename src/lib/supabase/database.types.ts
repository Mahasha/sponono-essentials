// Database types for supabase/migrations/20261206000000_schema.sql.
//
// Written to match the output of `supabase gen types typescript`, so you can
// regenerate them after schema changes:
//   npx supabase gen types typescript --project-id <ref> --schema public > src/lib/supabase/database.types.ts
// (keep the `Constants` export at the bottom if you regenerate by hand).

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      admin_users: {
        Row: {
          created_at: string;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      categories: {
        Row: {
          created_at: string;
          description: string | null;
          display_order: number;
          id: string;
          is_active: boolean;
          name: string;
          slug: string;
        };
        Insert: {
          created_at?: string;
          description?: string | null;
          display_order?: number;
          id?: string;
          is_active?: boolean;
          name: string;
          slug: string;
        };
        Update: {
          created_at?: string;
          description?: string | null;
          display_order?: number;
          id?: string;
          is_active?: boolean;
          name?: string;
          slug?: string;
        };
        Relationships: [];
      };
      order_items: {
        Row: {
          id: string;
          order_id: string;
          product_name_snapshot: string;
          quantity: number;
          unit_price_zar: number;
          variant_id: string;
          variant_label_snapshot: string;
        };
        Insert: {
          id?: string;
          order_id: string;
          product_name_snapshot: string;
          quantity: number;
          unit_price_zar: number;
          variant_id: string;
          variant_label_snapshot: string;
        };
        Update: {
          id?: string;
          order_id?: string;
          product_name_snapshot?: string;
          quantity?: number;
          unit_price_zar?: number;
          variant_id?: string;
          variant_label_snapshot?: string;
        };
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "order_items_variant_id_fkey";
            columns: ["variant_id"];
            isOneToOne: false;
            referencedRelation: "product_variants";
            referencedColumns: ["id"];
          },
        ];
      };
      order_number_counters: {
        Row: {
          last_value: number;
          year: number;
        };
        Insert: {
          last_value?: number;
          year: number;
        };
        Update: {
          last_value?: number;
          year?: number;
        };
        Relationships: [];
      };
      orders: {
        Row: {
          created_at: string;
          customer_name: string;
          customer_phone: string;
          delivery_address: string | null;
          delivery_method: Database["public"]["Enums"]["delivery_method"];
          id: string;
          notes: string | null;
          order_number: string;
          order_status: Database["public"]["Enums"]["order_status"];
          payment_method: Database["public"]["Enums"]["payment_method"];
          payment_status: Database["public"]["Enums"]["payment_status"];
          pop_upload_token: string;
          proof_of_payment_url: string | null;
          stock_deducted: boolean;
          total_zar: number;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          customer_name: string;
          customer_phone: string;
          delivery_address?: string | null;
          delivery_method: Database["public"]["Enums"]["delivery_method"];
          id?: string;
          notes?: string | null;
          order_number: string;
          order_status?: Database["public"]["Enums"]["order_status"];
          payment_method: Database["public"]["Enums"]["payment_method"];
          payment_status?: Database["public"]["Enums"]["payment_status"];
          pop_upload_token?: string;
          proof_of_payment_url?: string | null;
          stock_deducted?: boolean;
          total_zar: number;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          customer_name?: string;
          customer_phone?: string;
          delivery_address?: string | null;
          delivery_method?: Database["public"]["Enums"]["delivery_method"];
          id?: string;
          notes?: string | null;
          order_number?: string;
          order_status?: Database["public"]["Enums"]["order_status"];
          payment_method?: Database["public"]["Enums"]["payment_method"];
          payment_status?: Database["public"]["Enums"]["payment_status"];
          pop_upload_token?: string;
          proof_of_payment_url?: string | null;
          stock_deducted?: boolean;
          total_zar?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      product_variants: {
        Row: {
          attributes: Json;
          created_at: string;
          display_order: number;
          id: string;
          image_url: string | null;
          is_active: boolean;
          label: string;
          low_stock_threshold: number | null;
          price_zar: number;
          product_id: string;
          sku: string;
          stock_quantity: number;
        };
        Insert: {
          attributes?: Json;
          created_at?: string;
          display_order?: number;
          id?: string;
          image_url?: string | null;
          is_active?: boolean;
          label: string;
          low_stock_threshold?: number | null;
          price_zar: number;
          product_id: string;
          sku: string;
          stock_quantity?: number;
        };
        Update: {
          attributes?: Json;
          created_at?: string;
          display_order?: number;
          id?: string;
          image_url?: string | null;
          is_active?: boolean;
          label?: string;
          low_stock_threshold?: number | null;
          price_zar?: number;
          product_id?: string;
          sku?: string;
          stock_quantity?: number;
        };
        Relationships: [
          {
            foreignKeyName: "product_variants_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
        ];
      };
      products: {
        Row: {
          ingredients: string | null;
          allergens: string | null;
          shelf_life: string | null;
          search_keywords: string[];
          attribute_keys: string[];
          base_image_url: string | null;
          category_id: string;
          created_at: string;
          description: string | null;
          id: string;
          is_active: boolean;
          name: string;
          slug: string;
          updated_at: string;
        };
        Insert: {
          ingredients?: string | null;
          allergens?: string | null;
          shelf_life?: string | null;
          search_keywords?: string[];
          attribute_keys?: string[];
          base_image_url?: string | null;
          category_id: string;
          created_at?: string;
          description?: string | null;
          id?: string;
          is_active?: boolean;
          name: string;
          slug: string;
          updated_at?: string;
        };
        Update: {
          ingredients?: string | null;
          allergens?: string | null;
          shelf_life?: string | null;
          search_keywords?: string[];
          attribute_keys?: string[];
          base_image_url?: string | null;
          category_id?: string;
          created_at?: string;
          description?: string | null;
          id?: string;
          is_active?: boolean;
          name?: string;
          slug?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "products_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
        ];
      };
      stock_movements: {
        Row: {
          change_amount: number;
          created_at: string;
          created_by: string | null;
          id: string;
          new_quantity: number;
          note: string | null;
          previous_quantity: number;
          reason: Database["public"]["Enums"]["stock_movement_reason"];
          reference_order_id: string | null;
          variant_id: string;
        };
        Insert: {
          change_amount: number;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          new_quantity: number;
          note?: string | null;
          previous_quantity: number;
          reason: Database["public"]["Enums"]["stock_movement_reason"];
          reference_order_id?: string | null;
          variant_id: string;
        };
        Update: {
          change_amount?: number;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          new_quantity?: number;
          note?: string | null;
          previous_quantity?: number;
          reason?: Database["public"]["Enums"]["stock_movement_reason"];
          reference_order_id?: string | null;
          variant_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "stock_movements_reference_order_id_fkey";
            columns: ["reference_order_id"];
            isOneToOne: false;
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "stock_movements_variant_id_fkey";
            columns: ["variant_id"];
            isOneToOne: false;
            referencedRelation: "product_variants";
            referencedColumns: ["id"];
          },
        ];
      };
      store_settings: {
        Row: {
          phone: string | null;
          email: string | null;
          physical_address: string | null;
          business_hours: string | null;
          delivery_days: string | null;
          delivery_options: Json;
          default_low_stock_threshold: number;
          demo_mode: boolean;
          eft_account_holder: string | null;
          eft_account_number: string | null;
          eft_enabled: boolean;
          eft_bank_name: string | null;
          eft_branch_code: string | null;
          free_delivery_area: string;
          id: number;
          order_number_prefix: string;
          store_name: string;
          tagline: string | null;
          updated_at: string;
          whatsapp_number: string | null;
        };
        Insert: {
          phone?: string | null;
          email?: string | null;
          physical_address?: string | null;
          business_hours?: string | null;
          delivery_days?: string | null;
          delivery_options?: Json;
          default_low_stock_threshold?: number;
          demo_mode?: boolean;
          eft_account_holder?: string | null;
          eft_account_number?: string | null;
          eft_bank_name?: string | null;
          eft_branch_code?: string | null;
          free_delivery_area?: string;
          id?: number;
          order_number_prefix?: string;
          store_name?: string;
          tagline?: string | null;
          updated_at?: string;
          whatsapp_number?: string | null;
        };
        Update: {
          phone?: string | null;
          email?: string | null;
          physical_address?: string | null;
          business_hours?: string | null;
          delivery_days?: string | null;
          delivery_options?: Json;
          default_low_stock_threshold?: number;
          demo_mode?: boolean;
          eft_account_holder?: string | null;
          eft_account_number?: string | null;
          eft_bank_name?: string | null;
          eft_branch_code?: string | null;
          free_delivery_area?: string;
          id?: number;
          order_number_prefix?: string;
          store_name?: string;
          tagline?: string | null;
          updated_at?: string;
          whatsapp_number?: string | null;
        };
        Relationships: [];
      };
    };
    Views: {
      variant_stock_overview: {
        Row: {
          attributes: Json | null;
          category_id: string | null;
          category_name: string | null;
          created_at: string | null;
          display_order: number | null;
          effective_low_stock_threshold: number | null;
          image_url: string | null;
          is_active: boolean | null;
          is_low_stock: boolean | null;
          label: string | null;
          low_stock_threshold: number | null;
          price_zar: number | null;
          product_id: string | null;
          product_is_active: boolean | null;
          product_name: string | null;
          product_slug: string | null;
          sku: string | null;
          stock_quantity: number | null;
          stock_status: string | null;
          variant_id: string | null;
        };
        Relationships: [];
      };
    };
    Functions: {
      adjust_stock: {
        Args: {
          p_note: string;
          p_quantity: number;
          p_reason: Database["public"]["Enums"]["stock_movement_reason"];
          p_variant_id: string;
        };
        Returns: Json;
      };
      admin_dashboard_stats: {
        Args: never;
        Returns: Json;
      };
      attach_proof_of_payment: {
        Args: {
          p_customer_phone: string;
          p_file_path: string;
          p_order_number: string;
        };
        Returns: Json;
      };
      can_upload_payment_proof: {
        Args: { p_token: string };
        Returns: boolean;
      };
      get_order_tracking: {
        Args: {
          p_customer_phone: string;
          p_order_number: string;
        };
        Returns: Json;
      };
      is_admin: {
        Args: never;
        Returns: boolean;
      };
      place_order: {
        Args: {
          p_customer_name: string;
          p_customer_phone: string;
          p_delivery_address: string;
          p_delivery_method: Database["public"]["Enums"]["delivery_method"];
          p_items: Json;
          p_notes: string;
          p_payment_method: Database["public"]["Enums"]["payment_method"];
        };
        Returns: Json;
      };
      save_product_variants: {
        Args: {
          p_attribute_keys: string[];
          p_deleted_variant_ids?: string[];
          p_product_id: string;
          p_variants: Json;
        };
        Returns: Json;
      };
    };
    Enums: {
      delivery_method: "free_local_delivery" | "collection" | "outside_area_quote";
      order_status:
        | "pending"
        | "confirmed"
        | "ready_or_out_for_delivery"
        | "completed"
        | "cancelled";
      payment_method: "whatsapp" | "manual_eft" | "cash_on_delivery";
      payment_status: "unpaid" | "pop_uploaded" | "paid";
      stock_movement_reason:
        | "restock"
        | "order_confirmed"
        | "order_cancelled"
        | "damaged"
        | "manual_adjustment";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type PublicSchema = Database["public"];

export type Tables<T extends keyof PublicSchema["Tables"]> = PublicSchema["Tables"][T]["Row"];
export type TablesInsert<T extends keyof PublicSchema["Tables"]> = PublicSchema["Tables"][T]["Insert"];
export type TablesUpdate<T extends keyof PublicSchema["Tables"]> = PublicSchema["Tables"][T]["Update"];
export type Views<T extends keyof PublicSchema["Views"]> = PublicSchema["Views"][T]["Row"];
export type Enums<T extends keyof PublicSchema["Enums"]> = PublicSchema["Enums"][T];

export const Constants = {
  public: {
    Enums: {
      delivery_method: ["free_local_delivery", "collection", "outside_area_quote"],
      order_status: ["pending", "confirmed", "ready_or_out_for_delivery", "completed", "cancelled"],
      payment_method: ["whatsapp", "manual_eft", "cash_on_delivery"],
      payment_status: ["unpaid", "pop_uploaded", "paid"],
      stock_movement_reason: [
        "restock",
        "order_confirmed",
        "order_cancelled",
        "damaged",
        "manual_adjustment",
      ],
    },
  },
} as const;
