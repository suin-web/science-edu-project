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
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      activity_interactions: {
        Row: {
          activity_id: string
          comment: string | null
          created_at: string
          id: string
          reaction_type: string | null
          user_id: string
        }
        Insert: {
          activity_id: string
          comment?: string | null
          created_at?: string
          id?: string
          reaction_type?: string | null
          user_id: string
        }
        Update: {
          activity_id?: string
          comment?: string | null
          created_at?: string
          id?: string
          reaction_type?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "activity_interactions_activity_id_fkey"
            columns: ["activity_id"]
            isOneToOne: false
            referencedRelation: "class_activities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activity_interactions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      activity_topics: {
        Row: {
          classroom_id: string | null
          created_at: string
          description: string | null
          id: string
          title: string | null
        }
        Insert: {
          classroom_id?: string | null
          created_at?: string
          description?: string | null
          id?: string
          title?: string | null
        }
        Update: {
          classroom_id?: string | null
          created_at?: string
          description?: string | null
          id?: string
          title?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "activity_topics_classroom_id_fkey"
            columns: ["classroom_id"]
            isOneToOne: false
            referencedRelation: "classrooms"
            referencedColumns: ["id"]
          },
        ]
      }
      badges: {
        Row: {
          description: string | null
          id: string
          image_url: string | null
          name: string | null
        }
        Insert: {
          description?: string | null
          id?: string
          image_url?: string | null
          name?: string | null
        }
        Update: {
          description?: string | null
          id?: string
          image_url?: string | null
          name?: string | null
        }
        Relationships: []
      }
      class_activities: {
        Row: {
          classroom_id: string
          content: string
          created_at: string
          id: string
          image_urls: string[] | null
          is_pinned: boolean | null
          student_id: string
          title: string
          topic_id: string | null
        }
        Insert: {
          classroom_id: string
          content: string
          created_at?: string
          id?: string
          image_urls?: string[] | null
          is_pinned?: boolean | null
          student_id: string
          title: string
          topic_id?: string | null
        }
        Update: {
          classroom_id?: string
          content?: string
          created_at?: string
          id?: string
          image_urls?: string[] | null
          is_pinned?: boolean | null
          student_id?: string
          title?: string
          topic_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "class_activities_classroom_id_fkey"
            columns: ["classroom_id"]
            isOneToOne: false
            referencedRelation: "classrooms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "class_activities_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "class_activities_topic_id_fkey"
            columns: ["topic_id"]
            isOneToOne: false
            referencedRelation: "activity_topics"
            referencedColumns: ["id"]
          },
        ]
      }
      class_notices: {
        Row: {
          category: string | null
          classroom_id: string | null
          content: string | null
          created_at: string | null
          id: string
          teacher_id: string | null
          title: string | null
        }
        Insert: {
          category?: string | null
          classroom_id?: string | null
          content?: string | null
          created_at?: string | null
          id?: string
          teacher_id?: string | null
          title?: string | null
        }
        Update: {
          category?: string | null
          classroom_id?: string | null
          content?: string | null
          created_at?: string | null
          id?: string
          teacher_id?: string | null
          title?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "class_notices_classroom_id_fkey"
            columns: ["classroom_id"]
            isOneToOne: false
            referencedRelation: "classrooms"
            referencedColumns: ["id"]
          },
        ]
      }
      class_programs: {
        Row: {
          assigned_at: string
          classroom_id: string
          program_id: string
        }
        Insert: {
          assigned_at?: string
          classroom_id: string
          program_id: string
        }
        Update: {
          assigned_at?: string
          classroom_id?: string
          program_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "class_programs_classroom_id_fkey"
            columns: ["classroom_id"]
            isOneToOne: false
            referencedRelation: "classrooms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_class_programs_program"
            columns: ["program_id"]
            isOneToOne: false
            referencedRelation: "programs"
            referencedColumns: ["id"]
          },
        ]
      }
      class_qa: {
        Row: {
          answer: string | null
          classroom_id: string | null
          created_at: string | null
          id: string
          is_answered: boolean | null
          is_private: boolean | null
          question: string | null
          student_id: string | null
        }
        Insert: {
          answer?: string | null
          classroom_id?: string | null
          created_at?: string | null
          id?: string
          is_answered?: boolean | null
          is_private?: boolean | null
          question?: string | null
          student_id?: string | null
        }
        Update: {
          answer?: string | null
          classroom_id?: string | null
          created_at?: string | null
          id?: string
          is_answered?: boolean | null
          is_private?: boolean | null
          question?: string | null
          student_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "class_qa_classroom_id_fkey"
            columns: ["classroom_id"]
            isOneToOne: false
            referencedRelation: "classrooms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "class_qa_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      classroom_members: {
        Row: {
          classroom_id: string
          student_id: string
        }
        Insert: {
          classroom_id: string
          student_id: string
        }
        Update: {
          classroom_id?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "classroom_members_classroom_id_fkey"
            columns: ["classroom_id"]
            isOneToOne: false
            referencedRelation: "classrooms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "classroom_members_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      classrooms: {
        Row: {
          created_at: string | null
          description: string | null
          id: string
          invite_code: string | null
          is_active: boolean | null
          name: string
          teacher_id: string | null
        }
        Insert: {
          created_at?: string | null
          description?: string | null
          id?: string
          invite_code?: string | null
          is_active?: boolean | null
          name: string
          teacher_id?: string | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          id?: string
          invite_code?: string | null
          is_active?: boolean | null
          name?: string
          teacher_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "classrooms_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      hall_of_fame: {
        Row: {
          award_name: string
          classroom_id: string
          created_at: string | null
          id: string
          is_active: boolean | null
          student_id: string
          student_name: string
        }
        Insert: {
          award_name: string
          classroom_id: string
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          student_id: string
          student_name: string
        }
        Update: {
          award_name?: string
          classroom_id?: string
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          student_id?: string
          student_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "hall_of_fame_classroom_id_fkey"
            columns: ["classroom_id"]
            isOneToOne: false
            referencedRelation: "classrooms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hall_of_fame_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      inquiries: {
        Row: {
          content: string
          created_at: string
          id: string
          is_private: boolean
          password: string | null
          status: string
          title: string
          user_id: string | null
        }
        Insert: {
          content: string
          created_at?: string
          id?: string
          is_private?: boolean
          password?: string | null
          status?: string
          title: string
          user_id?: string | null
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          is_private?: boolean
          password?: string | null
          status?: string
          title?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "inquiries_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      inquiry_comments: {
        Row: {
          content: string
          created_at: string
          id: string
          inquiry_id: string
          is_admin: boolean
          user_id: string
        }
        Insert: {
          content: string
          created_at?: string
          id?: string
          inquiry_id: string
          is_admin?: boolean
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          inquiry_id?: string
          is_admin?: boolean
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "inquiry_comments_inquiry_id_fkey"
            columns: ["inquiry_id"]
            isOneToOne: false
            referencedRelation: "inquiries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inquiry_comments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      learning_logs: {
        Row: {
          created_at: string | null
          id: string
          meta_data: Json | null
          program_id: string | null
          progress_percent: number | null
          student_id: string | null
          study_time: number | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          meta_data?: Json | null
          program_id?: string | null
          progress_percent?: number | null
          student_id?: string | null
          study_time?: number | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          meta_data?: Json | null
          program_id?: string | null
          progress_percent?: number | null
          student_id?: string | null
          study_time?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "learning_logs_program_id_fkey"
            columns: ["program_id"]
            isOneToOne: false
            referencedRelation: "programs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "learning_logs_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notices: {
        Row: {
          category: string | null
          content: string | null
          created_at: string | null
          id: string
          title: string | null
        }
        Insert: {
          category?: string | null
          content?: string | null
          created_at?: string | null
          id?: string
          title?: string | null
        }
        Update: {
          category?: string | null
          content?: string | null
          created_at?: string | null
          id?: string
          title?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          class_room: number | null
          created_at: string | null
          email: string | null
          full_name: string | null
          grade: number | null
          id: string
          number: number | null
          role: string | null
          school_code: string | null
          school_name: string | null
        }
        Insert: {
          class_room?: number | null
          created_at?: string | null
          email?: string | null
          full_name?: string | null
          grade?: number | null
          id: string
          number?: number | null
          role?: string | null
          school_code?: string | null
          school_name?: string | null
        }
        Update: {
          class_room?: number | null
          created_at?: string | null
          email?: string | null
          full_name?: string | null
          grade?: number | null
          id?: string
          number?: number | null
          role?: string | null
          school_code?: string | null
          school_name?: string | null
        }
        Relationships: []
      }
      programs: {
        Row: {
          category: string[] | null
          created_at: string | null
          description: string | null
          id: string
          path_url: string | null
          school_level: string | null
          subject: string | null
          thumbnail_url: string | null
          title: string
          type: string[] | null
          unit_id: string | null
        }
        Insert: {
          category?: string[] | null
          created_at?: string | null
          description?: string | null
          id?: string
          path_url?: string | null
          school_level?: string | null
          subject?: string | null
          thumbnail_url?: string | null
          title: string
          type?: string[] | null
          unit_id?: string | null
        }
        Update: {
          category?: string[] | null
          created_at?: string | null
          description?: string | null
          id?: string
          path_url?: string | null
          school_level?: string | null
          subject?: string | null
          thumbnail_url?: string | null
          title?: string
          type?: string[] | null
          unit_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "programs_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["id"]
          },
        ]
      }
      student_badges: {
        Row: {
          badge_id: string
          created_at: string | null
          student_id: string
        }
        Insert: {
          badge_id: string
          created_at?: string | null
          student_id: string
        }
        Update: {
          badge_id?: string
          created_at?: string | null
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_badges_badge_id_fkey"
            columns: ["badge_id"]
            isOneToOne: false
            referencedRelation: "badges"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_badges_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      units: {
        Row: {
          created_at: string | null
          id: string
          level: number | null
          order_index: number | null
          parent_id: string | null
          subject: string
          title: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          level?: number | null
          order_index?: number | null
          parent_id?: string | null
          subject: string
          title: string
        }
        Update: {
          created_at?: string | null
          id?: string
          level?: number | null
          order_index?: number | null
          parent_id?: string | null
          subject?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "units_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["id"]
          },
        ]
      }
      user_access_logs: {
        Row: {
          accessed_at: string
          id: string
          user_id: string
        }
        Insert: {
          accessed_at?: string
          id?: string
          user_id: string
        }
        Update: {
          accessed_at?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      get_class_average_progress: {
        Args: { target_class_id: string }
        Returns: {
          avg_progress: number
        }[]
      }
      toggle_activity_pin: {
        Args: { new_status: boolean; target_id: string }
        Returns: undefined
      }
    }
    Enums: {
      [_ in never]: never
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
