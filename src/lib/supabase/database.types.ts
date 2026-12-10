export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18";
  };
  public: {
    Tables: {
      appointments: {
        Row: {
          created_at: string;
          duration_minutes: number;
          id: string;
          mechanic_id: string | null;
          notes: string | null;
          order_id: string | null;
          service_id: string;
          starts_at: string;
          status: string;
          updated_at: string;
          vehicle_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          duration_minutes: number;
          id?: string;
          mechanic_id?: string | null;
          notes?: string | null;
          order_id?: string | null;
          service_id: string;
          starts_at: string;
          status?: string;
          updated_at?: string;
          vehicle_id: string;
        };
        Update: {
          created_at?: string;
          duration_minutes?: number;
          id?: string;
          mechanic_id?: string | null;
          notes?: string | null;
          order_id?: string | null;
          service_id?: string;
          starts_at?: string;
          status?: string;
          updated_at?: string;
          vehicle_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "appointments_mechanic_id_fkey";
            columns: ["mechanic_id"];
            isOneToOne: false;
            referencedRelation: "mechanics";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "appointments_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: true;
            referencedRelation: "work_orders";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "appointments_service_id_fkey";
            columns: ["service_id"];
            isOneToOne: false;
            referencedRelation: "services";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "appointments_vehicle_id_fkey";
            columns: ["vehicle_id"];
            isOneToOne: false;
            referencedRelation: "vehicles";
            referencedColumns: ["id"];
          },
        ];
      };
      audit_logs: {
        Row: {
          action: string;
          actor_id: string | null;
          after_data: Json | null;
          before_data: Json | null;
          changed_at: string;
          id: number;
          row_id: string;
          table_name: string;
        };
        ComputedFields: never;
        Insert: {
          action: string;
          actor_id?: string | null;
          after_data?: Json | null;
          before_data?: Json | null;
          changed_at?: string;
          id?: never;
          row_id: string;
          table_name: string;
        };
        Update: {
          action?: string;
          actor_id?: string | null;
          after_data?: Json | null;
          before_data?: Json | null;
          changed_at?: string;
          id?: never;
          row_id?: string;
          table_name?: string;
        };
        Relationships: [];
      };
      customers: {
        Row: {
          active: boolean;
          address: string | null;
          created_at: string;
          document: string | null;
          email: string | null;
          full_name: string;
          id: string;
          notes: string | null;
          phone: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          active?: boolean;
          address?: string | null;
          created_at?: string;
          document?: string | null;
          email?: string | null;
          full_name: string;
          id?: string;
          notes?: string | null;
          phone: string;
          updated_at?: string;
        };
        Update: {
          active?: boolean;
          address?: string | null;
          created_at?: string;
          document?: string | null;
          email?: string | null;
          full_name?: string;
          id?: string;
          notes?: string | null;
          phone?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      estimate_items: {
        Row: {
          description: string;
          discount: number;
          estimate_id: string;
          id: string;
          quantity: number;
          tax_rate: number;
          total: number | null;
          unit_price: number;
        };
        ComputedFields: never;
        Insert: {
          description: string;
          discount?: number;
          estimate_id: string;
          id?: string;
          quantity: number;
          tax_rate?: number;
          total?: never;
          unit_price: number;
        };
        Update: {
          description?: string;
          discount?: number;
          estimate_id?: string;
          id?: string;
          quantity?: number;
          tax_rate?: number;
          total?: never;
          unit_price?: number;
        };
        Relationships: [
          {
            foreignKeyName: "estimate_items_estimate_id_fkey";
            columns: ["estimate_id"];
            isOneToOne: false;
            referencedRelation: "estimates";
            referencedColumns: ["id"];
          },
        ];
      };
      estimates: {
        Row: {
          created_at: string;
          estimate_number: number;
          id: string;
          issued_at: string;
          order_id: string;
          status: Database["public"]["Enums"]["estimate_status"];
          updated_at: string;
          valid_until: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          estimate_number?: never;
          id?: string;
          issued_at?: string;
          order_id: string;
          status?: Database["public"]["Enums"]["estimate_status"];
          updated_at?: string;
          valid_until?: string | null;
        };
        Update: {
          created_at?: string;
          estimate_number?: never;
          id?: string;
          issued_at?: string;
          order_id?: string;
          status?: Database["public"]["Enums"]["estimate_status"];
          updated_at?: string;
          valid_until?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "estimates_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "work_orders";
            referencedColumns: ["id"];
          },
        ];
      };
      inventory_movements: {
        Row: {
          actor_id: string | null;
          created_at: string;
          id: string;
          kind: Database["public"]["Enums"]["stock_kind"];
          notes: string | null;
          order_part_id: string | null;
          part_id: string;
          quantity_delta: number;
          unit_cost: number;
        };
        ComputedFields: never;
        Insert: {
          actor_id?: string | null;
          created_at?: string;
          id: string;
          kind: Database["public"]["Enums"]["stock_kind"];
          notes?: string | null;
          order_part_id?: string | null;
          part_id: string;
          quantity_delta: number;
          unit_cost: number;
        };
        Update: {
          actor_id?: string | null;
          created_at?: string;
          id?: string;
          kind?: Database["public"]["Enums"]["stock_kind"];
          notes?: string | null;
          order_part_id?: string | null;
          part_id?: string;
          quantity_delta?: number;
          unit_cost?: number;
        };
        Relationships: [
          {
            foreignKeyName: "inventory_movements_actor_id_fkey";
            columns: ["actor_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "inventory_movements_order_part_id_part_id_fkey";
            columns: ["order_part_id", "part_id"];
            isOneToOne: false;
            referencedRelation: "work_order_parts";
            referencedColumns: ["id", "part_id"];
          },
          {
            foreignKeyName: "inventory_movements_part_id_fkey";
            columns: ["part_id"];
            isOneToOne: false;
            referencedRelation: "parts";
            referencedColumns: ["id"];
          },
        ];
      };
      invoice_items: {
        Row: {
          description: string;
          discount: number;
          id: string;
          invoice_id: string;
          quantity: number;
          tax_rate: number;
          total: number | null;
          unit_price: number;
        };
        ComputedFields: never;
        Insert: {
          description: string;
          discount?: number;
          id?: string;
          invoice_id: string;
          quantity: number;
          tax_rate?: number;
          total?: never;
          unit_price: number;
        };
        Update: {
          description?: string;
          discount?: number;
          id?: string;
          invoice_id?: string;
          quantity?: number;
          tax_rate?: number;
          total?: never;
          unit_price?: number;
        };
        Relationships: [
          {
            foreignKeyName: "invoice_items_invoice_id_fkey";
            columns: ["invoice_id"];
            isOneToOne: false;
            referencedRelation: "invoices";
            referencedColumns: ["id"];
          },
        ];
      };
      invoices: {
        Row: {
          created_at: string;
          id: string;
          invoice_number: number;
          issued_at: string;
          order_id: string;
          status: Database["public"]["Enums"]["invoice_status"];
          total: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          invoice_number?: never;
          issued_at?: string;
          order_id: string;
          status?: Database["public"]["Enums"]["invoice_status"];
          total: number;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          invoice_number?: never;
          issued_at?: string;
          order_id?: string;
          status?: Database["public"]["Enums"]["invoice_status"];
          total?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "invoices_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "work_orders";
            referencedColumns: ["id"];
          },
        ];
      };
      mechanics: {
        Row: {
          active: boolean;
          available: boolean;
          created_at: string;
          document: string | null;
          email: string | null;
          full_name: string;
          hired_on: string;
          id: string;
          phone: string;
          profile_id: string | null;
          specialty: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          active?: boolean;
          available?: boolean;
          created_at?: string;
          document?: string | null;
          email?: string | null;
          full_name: string;
          hired_on?: string;
          id?: string;
          phone: string;
          profile_id?: string | null;
          specialty: string;
          updated_at?: string;
        };
        Update: {
          active?: boolean;
          available?: boolean;
          created_at?: string;
          document?: string | null;
          email?: string | null;
          full_name?: string;
          hired_on?: string;
          id?: string;
          phone?: string;
          profile_id?: string | null;
          specialty?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "mechanics_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      notifications: {
        Row: {
          created_at: string;
          id: string;
          message: string | null;
          read_at: string | null;
          title: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          message?: string | null;
          read_at?: string | null;
          title: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          message?: string | null;
          read_at?: string | null;
          title?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "notifications_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      parts: {
        Row: {
          active: boolean;
          brand: string | null;
          category: string;
          created_at: string;
          description: string | null;
          id: string;
          location: string | null;
          minimum_stock: number;
          name: string;
          sale_price: number;
          sku: string;
          stock: number;
          supplier_id: string | null;
          unit_cost: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          active?: boolean;
          brand?: string | null;
          category: string;
          created_at?: string;
          description?: string | null;
          id?: string;
          location?: string | null;
          minimum_stock?: number;
          name: string;
          sale_price: number;
          sku: string;
          stock?: number;
          supplier_id?: string | null;
          unit_cost: number;
          updated_at?: string;
        };
        Update: {
          active?: boolean;
          brand?: string | null;
          category?: string;
          created_at?: string;
          description?: string | null;
          id?: string;
          location?: string | null;
          minimum_stock?: number;
          name?: string;
          sale_price?: number;
          sku?: string;
          stock?: number;
          supplier_id?: string | null;
          unit_cost?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "parts_supplier_id_fkey";
            columns: ["supplier_id"];
            isOneToOne: false;
            referencedRelation: "suppliers";
            referencedColumns: ["id"];
          },
        ];
      };
      payments: {
        Row: {
          amount: number;
          id: string;
          invoice_id: string;
          method: Database["public"]["Enums"]["payment_method"];
          paid_at: string;
          recorded_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          amount: number;
          id: string;
          invoice_id: string;
          method: Database["public"]["Enums"]["payment_method"];
          paid_at?: string;
          recorded_by?: string | null;
        };
        Update: {
          amount?: number;
          id?: string;
          invoice_id?: string;
          method?: Database["public"]["Enums"]["payment_method"];
          paid_at?: string;
          recorded_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "payments_invoice_id_fkey";
            columns: ["invoice_id"];
            isOneToOne: false;
            referencedRelation: "invoices";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "payments_recorded_by_fkey";
            columns: ["recorded_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          active: boolean;
          created_at: string;
          full_name: string;
          id: string;
          role: Database["public"]["Enums"]["staff_role"];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          active?: boolean;
          created_at?: string;
          full_name: string;
          id: string;
          role: Database["public"]["Enums"]["staff_role"];
          updated_at?: string;
        };
        Update: {
          active?: boolean;
          created_at?: string;
          full_name?: string;
          id?: string;
          role?: Database["public"]["Enums"]["staff_role"];
          updated_at?: string;
        };
        Relationships: [];
      };
      services: {
        Row: {
          active: boolean;
          base_price: number;
          category: string;
          created_at: string;
          description: string | null;
          duration_minutes: number;
          id: string;
          name: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          active?: boolean;
          base_price: number;
          category: string;
          created_at?: string;
          description?: string | null;
          duration_minutes: number;
          id?: string;
          name: string;
          updated_at?: string;
        };
        Update: {
          active?: boolean;
          base_price?: number;
          category?: string;
          created_at?: string;
          description?: string | null;
          duration_minutes?: number;
          id?: string;
          name?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      suppliers: {
        Row: {
          active: boolean;
          address: string | null;
          contact: string | null;
          created_at: string;
          email: string | null;
          id: string;
          name: string;
          notes: string | null;
          phone: string | null;
          tax_id: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          active?: boolean;
          address?: string | null;
          contact?: string | null;
          created_at?: string;
          email?: string | null;
          id?: string;
          name: string;
          notes?: string | null;
          phone?: string | null;
          tax_id?: string | null;
          updated_at?: string;
        };
        Update: {
          active?: boolean;
          address?: string | null;
          contact?: string | null;
          created_at?: string;
          email?: string | null;
          id?: string;
          name?: string;
          notes?: string | null;
          phone?: string | null;
          tax_id?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      vehicle_mileage: {
        Row: {
          id: number;
          mileage: number;
          recorded_at: string;
          recorded_by: string | null;
          vehicle_id: string;
        };
        ComputedFields: never;
        Insert: {
          id?: never;
          mileage: number;
          recorded_at?: string;
          recorded_by?: string | null;
          vehicle_id: string;
        };
        Update: {
          id?: never;
          mileage?: number;
          recorded_at?: string;
          recorded_by?: string | null;
          vehicle_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "vehicle_mileage_recorded_by_fkey";
            columns: ["recorded_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "vehicle_mileage_vehicle_id_fkey";
            columns: ["vehicle_id"];
            isOneToOne: false;
            referencedRelation: "vehicles";
            referencedColumns: ["id"];
          },
        ];
      };
      vehicle_photos: {
        Row: {
          created_at: string;
          id: string;
          object_path: string;
          vehicle_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          object_path: string;
          vehicle_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          object_path?: string;
          vehicle_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "vehicle_photos_vehicle_id_fkey";
            columns: ["vehicle_id"];
            isOneToOne: false;
            referencedRelation: "vehicles";
            referencedColumns: ["id"];
          },
        ];
      };
      vehicles: {
        Row: {
          active: boolean;
          color: string | null;
          created_at: string;
          customer_id: string;
          fuel: string | null;
          id: string;
          make: string;
          mileage: number;
          model: string;
          model_year: number;
          notes: string | null;
          plate: string;
          transmission: string | null;
          updated_at: string;
          vehicle_type: string | null;
          vin: string | null;
        };
        ComputedFields: never;
        Insert: {
          active?: boolean;
          color?: string | null;
          created_at?: string;
          customer_id: string;
          fuel?: string | null;
          id?: string;
          make: string;
          mileage?: number;
          model: string;
          model_year: number;
          notes?: string | null;
          plate: string;
          transmission?: string | null;
          updated_at?: string;
          vehicle_type?: string | null;
          vin?: string | null;
        };
        Update: {
          active?: boolean;
          color?: string | null;
          created_at?: string;
          customer_id?: string;
          fuel?: string | null;
          id?: string;
          make?: string;
          mileage?: number;
          model?: string;
          model_year?: number;
          notes?: string | null;
          plate?: string;
          transmission?: string | null;
          updated_at?: string;
          vehicle_type?: string | null;
          vin?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "vehicles_customer_id_fkey";
            columns: ["customer_id"];
            isOneToOne: false;
            referencedRelation: "customers";
            referencedColumns: ["id"];
          },
        ];
      };
      work_order_history: {
        Row: {
          changed_by: string | null;
          created_at: string;
          id: number;
          notes: string | null;
          order_id: string;
          previous_status: Database["public"]["Enums"]["order_status"] | null;
          status: Database["public"]["Enums"]["order_status"];
        };
        ComputedFields: never;
        Insert: {
          changed_by?: string | null;
          created_at?: string;
          id?: never;
          notes?: string | null;
          order_id: string;
          previous_status?: Database["public"]["Enums"]["order_status"] | null;
          status: Database["public"]["Enums"]["order_status"];
        };
        Update: {
          changed_by?: string | null;
          created_at?: string;
          id?: never;
          notes?: string | null;
          order_id?: string;
          previous_status?: Database["public"]["Enums"]["order_status"] | null;
          status?: Database["public"]["Enums"]["order_status"];
        };
        Relationships: [
          {
            foreignKeyName: "work_order_history_changed_by_fkey";
            columns: ["changed_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "work_order_history_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "work_orders";
            referencedColumns: ["id"];
          },
        ];
      };
      work_order_mechanics: {
        Row: {
          assigned_at: string;
          mechanic_id: string;
          order_id: string;
        };
        ComputedFields: never;
        Insert: {
          assigned_at?: string;
          mechanic_id: string;
          order_id: string;
        };
        Update: {
          assigned_at?: string;
          mechanic_id?: string;
          order_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "work_order_mechanics_mechanic_id_fkey";
            columns: ["mechanic_id"];
            isOneToOne: false;
            referencedRelation: "mechanics";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "work_order_mechanics_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "work_orders";
            referencedColumns: ["id"];
          },
        ];
      };
      work_order_parts: {
        Row: {
          description: string;
          id: string;
          order_id: string;
          part_id: string;
          quantity: number;
          unit_price: number;
        };
        ComputedFields: never;
        Insert: {
          description: string;
          id?: string;
          order_id: string;
          part_id: string;
          quantity: number;
          unit_price: number;
        };
        Update: {
          description?: string;
          id?: string;
          order_id?: string;
          part_id?: string;
          quantity?: number;
          unit_price?: number;
        };
        Relationships: [
          {
            foreignKeyName: "work_order_parts_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "work_orders";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "work_order_parts_part_id_fkey";
            columns: ["part_id"];
            isOneToOne: false;
            referencedRelation: "parts";
            referencedColumns: ["id"];
          },
        ];
      };
      work_order_services: {
        Row: {
          description: string;
          id: string;
          order_id: string;
          quantity: number;
          service_id: string;
          unit_price: number;
        };
        ComputedFields: never;
        Insert: {
          description: string;
          id?: string;
          order_id: string;
          quantity: number;
          service_id: string;
          unit_price: number;
        };
        Update: {
          description?: string;
          id?: string;
          order_id?: string;
          quantity?: number;
          service_id?: string;
          unit_price?: number;
        };
        Relationships: [
          {
            foreignKeyName: "work_order_services_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "work_orders";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "work_order_services_service_id_fkey";
            columns: ["service_id"];
            isOneToOne: false;
            referencedRelation: "services";
            referencedColumns: ["id"];
          },
        ];
      };
      work_orders: {
        Row: {
          completed_at: string | null;
          created_at: string;
          diagnosis: string | null;
          due_at: string | null;
          id: string;
          intake_mileage: number;
          notes: string | null;
          order_number: number;
          priority: string;
          progress: number;
          reason: string;
          received_at: string;
          reported_issues: string | null;
          status: Database["public"]["Enums"]["order_status"];
          updated_at: string;
          vehicle_id: string;
        };
        ComputedFields: never;
        Insert: {
          completed_at?: string | null;
          created_at?: string;
          diagnosis?: string | null;
          due_at?: string | null;
          id?: string;
          intake_mileage: number;
          notes?: string | null;
          order_number?: never;
          priority?: string;
          progress?: number;
          reason: string;
          received_at?: string;
          reported_issues?: string | null;
          status?: Database["public"]["Enums"]["order_status"];
          updated_at?: string;
          vehicle_id: string;
        };
        Update: {
          completed_at?: string | null;
          created_at?: string;
          diagnosis?: string | null;
          due_at?: string | null;
          id?: string;
          intake_mileage?: number;
          notes?: string | null;
          order_number?: never;
          priority?: string;
          progress?: number;
          reason?: string;
          received_at?: string;
          reported_issues?: string | null;
          status?: Database["public"]["Enums"]["order_status"];
          updated_at?: string;
          vehicle_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "work_orders_vehicle_id_fkey";
            columns: ["vehicle_id"];
            isOneToOne: false;
            referencedRelation: "vehicles";
            referencedColumns: ["id"];
          },
        ];
      };
      workshop_settings: {
        Row: {
          address: string | null;
          currency: string;
          email: string | null;
          id: boolean;
          logo_path: string | null;
          name: string;
          phone: string | null;
          tax_rate: number;
          time_zone: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          address?: string | null;
          currency?: string;
          email?: string | null;
          id?: boolean;
          logo_path?: string | null;
          name: string;
          phone?: string | null;
          tax_rate?: number;
          time_zone?: string;
          updated_at?: string;
        };
        Update: {
          address?: string | null;
          currency?: string;
          email?: string | null;
          id?: boolean;
          logo_path?: string | null;
          name?: string;
          phone?: string | null;
          tax_rate?: number;
          time_zone?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      add_order_part: {
        Args: { target_order: string; target_part: string; units: number };
        Returns: string;
      };
      add_order_service: {
        Args: { target_order: string; target_service: string; units: number };
        Returns: string;
      };
      consume_order_part: { Args: { target_line: string }; Returns: string };
      convert_appointment: {
        Args: { appointment_id: string };
        Returns: string;
      };
      dashboard_alerts: {
        Args: Record<PropertyKey, never>;
        Returns: {
          low_stock: number;
          pending_balance: number;
        }[];
      };
      dashboard_finance: {
        Args: { bucket: string; range_end: string; range_start: string };
        Returns: {
          bucket_date: string;
          cost: number;
          income: number;
        }[];
      };
      dashboard_workload: {
        Args: Record<PropertyKey, never>;
        Returns: {
          order_count: number;
          status: Database["public"]["Enums"]["order_status"];
          vehicles: number;
        }[];
      };
      decide_estimate: {
        Args: {
          decision: Database["public"]["Enums"]["estimate_status"];
          target_estimate: string;
        };
        Returns: string;
      };
      issue_estimate: {
        Args: { target_order: string; valid_days: number };
        Returns: string;
      };
      issue_invoice: { Args: { target_order: string }; Returns: string };
      move_inventory: {
        Args: {
          delta: number;
          memo?: string;
          movement_kind: Database["public"]["Enums"]["stock_kind"];
          request_id: string;
          target_order_part?: string;
          target_part: string;
        };
        Returns: string;
      };
      open_work_order: {
        Args: {
          assignee?: string;
          intake_priority: string;
          intake_reason: string;
          request_id: string;
          target_vehicle: string;
        };
        Returns: string;
      };
      record_payment: {
        Args: {
          paid_amount: number;
          paid_method: Database["public"]["Enums"]["payment_method"];
          request_id: string;
          target_invoice: string;
        };
        Returns: string;
      };
      search_workspace: {
        Args: { result_limit?: number; term: string };
        Returns: {
          detail: string;
          id: string;
          kind: string;
          label: string;
        }[];
      };
      update_work_order: {
        Args: {
          change_note: string;
          diagnosis_text: string;
          expected_status: Database["public"]["Enums"]["order_status"];
          next_status: Database["public"]["Enums"]["order_status"];
          progress_value: number;
          target_order: string;
        };
        Returns: string;
      };
    };
    Enums: {
      estimate_status:
        "draft" | "pending" | "approved" | "rejected" | "expired";
      invoice_status: "pending" | "partial" | "paid" | "void";
      order_status:
        | "received"
        | "diagnosis"
        | "approval"
        | "approved"
        | "repair"
        | "ready"
        | "done"
        | "cancelled";
      payment_method: "cash" | "card" | "transfer" | "other";
      staff_role: "admin" | "reception" | "mechanic";
      stock_kind: "entry" | "exit" | "adjustment" | "consumption";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<
  keyof Database,
  "public"
>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      estimate_status: ["draft", "pending", "approved", "rejected", "expired"],
      invoice_status: ["pending", "partial", "paid", "void"],
      order_status: [
        "received",
        "diagnosis",
        "approval",
        "approved",
        "repair",
        "ready",
        "done",
        "cancelled",
      ],
      payment_method: ["cash", "card", "transfer", "other"],
      staff_role: ["admin", "reception", "mechanic"],
      stock_kind: ["entry", "exit", "adjustment", "consumption"],
    },
  },
} as const;
