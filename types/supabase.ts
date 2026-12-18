export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: '12.2.3 (519615d)';
  };
  public: {
    Tables: {
      AccessLog: {
        Row: {
          accept_language: string | null;
          city: string | null;
          client_seen_at: string | null;
          country: string | null;
          created_at: string;
          interacted: boolean | null;
          ip: string | null;
          language: string | null;
          method: string | null;
          path: string | null;
          referer: string | null;
          region: string | null;
          screen: string | null;
          search: string | null;
          sections: Json | null;
          timezone: string | null;
          touch_points: number | null;
          user_agent: string | null;
          visible_seconds: number | null;
          visit_id: string;
          visitor_id: string | null;
          webdriver: boolean | null;
        };
        Insert: {
          accept_language?: string | null;
          city?: string | null;
          client_seen_at?: string | null;
          country?: string | null;
          created_at?: string;
          interacted?: boolean | null;
          ip?: string | null;
          language?: string | null;
          method?: string | null;
          path?: string | null;
          referer?: string | null;
          region?: string | null;
          screen?: string | null;
          search?: string | null;
          sections?: Json | null;
          timezone?: string | null;
          touch_points?: number | null;
          user_agent?: string | null;
          visible_seconds?: number | null;
          visit_id: string;
          visitor_id?: string | null;
          webdriver?: boolean | null;
        };
        Update: {
          accept_language?: string | null;
          city?: string | null;
          client_seen_at?: string | null;
          country?: string | null;
          created_at?: string;
          interacted?: boolean | null;
          ip?: string | null;
          language?: string | null;
          method?: string | null;
          path?: string | null;
          referer?: string | null;
          region?: string | null;
          screen?: string | null;
          search?: string | null;
          sections?: Json | null;
          timezone?: string | null;
          touch_points?: number | null;
          user_agent?: string | null;
          visible_seconds?: number | null;
          visit_id?: string;
          visitor_id?: string | null;
          webdriver?: boolean | null;
        };
        Relationships: [];
      };
      GuestBook: {
        Row: {
          content: string;
          created_at: string;
          deleted_YN: boolean;
          id: number;
          name: string;
          password: string;
          updated_at: string | null;
        };
        Insert: {
          content: string;
          created_at?: string;
          deleted_YN?: boolean;
          id?: number;
          name: string;
          password: string;
          updated_at?: string | null;
        };
        Update: {
          content?: string;
          created_at?: string;
          deleted_YN?: boolean;
          id?: number;
          name?: string;
          password?: string;
          updated_at?: string | null;
        };
        Relationships: [];
      };
      Total: {
        Row: {
          created_at: string;
          data: Json | null;
          id: number;
        };
        Insert: {
          created_at?: string;
          data?: Json | null;
          id?: number;
        };
        Update: {
          created_at?: string;
          data?: Json | null;
          id?: number;
        };
        Relationships: [];
      };
    };
    Views: {
      AccessLogReport: {
        Row: {
          accept_language: string | null;
          city: string | null;
          client_seen_at: string | null;
          country: string | null;
          created_at: string | null;
          interacted: boolean | null;
          ip: string | null;
          language: string | null;
          method: string | null;
          path: string | null;
          referer: string | null;
          region: string | null;
          screen: string | null;
          search: string | null;
          sections: Json | null;
          timezone: string | null;
          touch_points: number | null;
          user_agent: string | null;
          visible_seconds: number | null;
          visit_id: string | null;
          visited_at_kst: string | null;
          visitor_id: string | null;
          visitor_type: string | null;
          webdriver: boolean | null;
        };
        Relationships: [];
      };
    };
    Functions: {
      [_ in never]: never;
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, 'public'>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    ? (DefaultSchema['Tables'] & DefaultSchema['Views'])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema['Tables']
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema['Tables']
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema['Enums']
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums']
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums'][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums']
    ? DefaultSchema['Enums'][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema['CompositeTypes']
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes'][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes']
    ? DefaultSchema['CompositeTypes'][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {},
  },
} as const;
