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
      ai_messages: {
        Row: {
          content: string;
          context_key: string;
          context_type: string;
          created_at: string;
          id: number;
          role: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          content: string;
          context_key?: string;
          context_type: string;
          created_at?: string;
          id?: never;
          role: string;
          user_id: string;
        };
        Update: {
          content?: string;
          context_key?: string;
          context_type?: string;
          created_at?: string;
          id?: never;
          role?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      ai_usage: {
        Row: {
          cost_usd: number;
          day: string;
          input_tokens: number;
          output_tokens: number;
          requests: number;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          cost_usd?: number;
          day: string;
          input_tokens?: number;
          output_tokens?: number;
          requests?: number;
          user_id: string;
        };
        Update: {
          cost_usd?: number;
          day?: string;
          input_tokens?: number;
          output_tokens?: number;
          requests?: number;
          user_id?: string;
        };
        Relationships: [];
      };
      content_reports: {
        Row: {
          created_at: string;
          id: number;
          item_key: string;
          item_type: string;
          message: string;
          resolved_at: string | null;
          resolved_by: string | null;
          status: string;
          user_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: never;
          item_key: string;
          item_type: string;
          message: string;
          resolved_at?: string | null;
          resolved_by?: string | null;
          status?: string;
          user_id?: string | null;
        };
        Update: {
          created_at?: string;
          id?: never;
          item_key?: string;
          item_type?: string;
          message?: string;
          resolved_at?: string | null;
          resolved_by?: string | null;
          status?: string;
          user_id?: string | null;
        };
        Relationships: [];
      };
      daily_activity: {
        Row: {
          correct: number;
          day: string;
          lessons: number;
          new_cards: number;
          reviews: number;
          study_seconds: number;
          user_id: string;
          xp: number;
        };
        ComputedFields: never;
        Insert: {
          correct?: number;
          day: string;
          lessons?: number;
          new_cards?: number;
          reviews?: number;
          study_seconds?: number;
          user_id: string;
          xp?: number;
        };
        Update: {
          correct?: number;
          day?: string;
          lessons?: number;
          new_cards?: number;
          reviews?: number;
          study_seconds?: number;
          user_id?: string;
          xp?: number;
        };
        Relationships: [];
      };
      grammar_points: {
        Row: {
          ai_meta: NonNullable<Json>;
          confusables: NonNullable<Json>;
          created_at: string;
          examples: NonNullable<Json>;
          explanation_md: string;
          formation: string;
          id: number;
          jlpt_level: Database["public"]["Enums"]["jlpt_level"];
          license: string;
          meaning_vi: string;
          nuance_md: string;
          pattern: string;
          position: number;
          published_at: string | null;
          reading: string | null;
          search_text: string | null;
          slug: string;
          source: string;
          status: Database["public"]["Enums"]["content_status"];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          ai_meta?: NonNullable<Json>;
          confusables?: NonNullable<Json>;
          created_at?: string;
          examples?: NonNullable<Json>;
          explanation_md?: string;
          formation?: string;
          id?: never;
          jlpt_level: Database["public"]["Enums"]["jlpt_level"];
          license?: string;
          meaning_vi: string;
          nuance_md?: string;
          pattern: string;
          position?: number;
          published_at?: string | null;
          reading?: string | null;
          search_text?: never;
          slug: string;
          source?: string;
          status?: Database["public"]["Enums"]["content_status"];
          updated_at?: string;
        };
        Update: {
          ai_meta?: NonNullable<Json>;
          confusables?: NonNullable<Json>;
          created_at?: string;
          examples?: NonNullable<Json>;
          explanation_md?: string;
          formation?: string;
          id?: never;
          jlpt_level?: Database["public"]["Enums"]["jlpt_level"];
          license?: string;
          meaning_vi?: string;
          nuance_md?: string;
          pattern?: string;
          position?: number;
          published_at?: string | null;
          reading?: string | null;
          search_text?: never;
          slug?: string;
          source?: string;
          status?: Database["public"]["Enums"]["content_status"];
          updated_at?: string;
        };
        Relationships: [];
      };
      kanji: {
        Row: {
          ai_meta: NonNullable<Json>;
          character: string;
          created_at: string;
          frequency_rank: number | null;
          grade: number | null;
          han_viet: string[];
          jlpt_level: Database["public"]["Enums"]["jlpt_level"] | null;
          kunyomi: string[];
          license: string;
          meaning_en: string[];
          meaning_vi: string | null;
          mnemonic_vi: string | null;
          onyomi: string[];
          position: number;
          published_at: string | null;
          source: string;
          status: Database["public"]["Enums"]["content_status"];
          stroke_count: number | null;
          strokes: string[];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          ai_meta?: NonNullable<Json>;
          character: string;
          created_at?: string;
          frequency_rank?: number | null;
          grade?: number | null;
          han_viet?: string[];
          jlpt_level?: Database["public"]["Enums"]["jlpt_level"] | null;
          kunyomi?: string[];
          license?: string;
          meaning_en?: string[];
          meaning_vi?: string | null;
          mnemonic_vi?: string | null;
          onyomi?: string[];
          position?: number;
          published_at?: string | null;
          source?: string;
          status?: Database["public"]["Enums"]["content_status"];
          stroke_count?: number | null;
          strokes?: string[];
          updated_at?: string;
        };
        Update: {
          ai_meta?: NonNullable<Json>;
          character?: string;
          created_at?: string;
          frequency_rank?: number | null;
          grade?: number | null;
          han_viet?: string[];
          jlpt_level?: Database["public"]["Enums"]["jlpt_level"] | null;
          kunyomi?: string[];
          license?: string;
          meaning_en?: string[];
          meaning_vi?: string | null;
          mnemonic_vi?: string | null;
          onyomi?: string[];
          position?: number;
          published_at?: string | null;
          source?: string;
          status?: Database["public"]["Enums"]["content_status"];
          stroke_count?: number | null;
          strokes?: string[];
          updated_at?: string;
        };
        Relationships: [];
      };
      lesson_progress: {
        Row: {
          best_score: number | null;
          completed_at: string | null;
          grammar_id: number | null;
          passage_id: number | null;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          best_score?: number | null;
          completed_at?: string | null;
          grammar_id?: number | null;
          passage_id?: number | null;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          best_score?: number | null;
          completed_at?: string | null;
          grammar_id?: number | null;
          passage_id?: number | null;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "lesson_progress_grammar_id_fkey";
            columns: ["grammar_id"];
            isOneToOne: false;
            referencedRelation: "grammar_points";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lesson_progress_passage_id_fkey";
            columns: ["passage_id"];
            isOneToOne: false;
            referencedRelation: "passages";
            referencedColumns: ["id"];
          },
        ];
      };
      mock_test_attempts: {
        Row: {
          answers: NonNullable<Json>;
          current_section: string | null;
          id: string;
          mock_test_id: number;
          result: Json | null;
          section_times: NonNullable<Json>;
          started_at: string;
          status: string;
          submitted_at: string | null;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          answers?: NonNullable<Json>;
          current_section?: string | null;
          id?: string;
          mock_test_id: number;
          result?: Json | null;
          section_times?: NonNullable<Json>;
          started_at?: string;
          status?: string;
          submitted_at?: string | null;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          answers?: NonNullable<Json>;
          current_section?: string | null;
          id?: string;
          mock_test_id?: number;
          result?: Json | null;
          section_times?: NonNullable<Json>;
          started_at?: string;
          status?: string;
          submitted_at?: string | null;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "mock_test_attempts_mock_test_id_fkey";
            columns: ["mock_test_id"];
            isOneToOne: false;
            referencedRelation: "mock_tests";
            referencedColumns: ["id"];
          },
        ];
      };
      mock_test_items: {
        Row: {
          mock_test_id: number;
          points: number;
          position: number;
          question_id: number;
          section_key: string;
        };
        ComputedFields: never;
        Insert: {
          mock_test_id: number;
          points?: number;
          position: number;
          question_id: number;
          section_key: string;
        };
        Update: {
          mock_test_id?: number;
          points?: number;
          position?: number;
          question_id?: number;
          section_key?: string;
        };
        Relationships: [
          {
            foreignKeyName: "mock_test_items_mock_test_id_fkey";
            columns: ["mock_test_id"];
            isOneToOne: false;
            referencedRelation: "mock_tests";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "mock_test_items_question_id_fkey";
            columns: ["question_id"];
            isOneToOne: false;
            referencedRelation: "questions";
            referencedColumns: ["id"];
          },
        ];
      };
      mock_tests: {
        Row: {
          ai_meta: NonNullable<Json>;
          created_at: string;
          description: string;
          id: number;
          jlpt_level: Database["public"]["Enums"]["jlpt_level"];
          published_at: string | null;
          scoring: NonNullable<Json>;
          sections: NonNullable<Json>;
          slug: string;
          status: Database["public"]["Enums"]["content_status"];
          title: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          ai_meta?: NonNullable<Json>;
          created_at?: string;
          description?: string;
          id?: never;
          jlpt_level: Database["public"]["Enums"]["jlpt_level"];
          published_at?: string | null;
          scoring?: NonNullable<Json>;
          sections?: NonNullable<Json>;
          slug: string;
          status?: Database["public"]["Enums"]["content_status"];
          title: string;
          updated_at?: string;
        };
        Update: {
          ai_meta?: NonNullable<Json>;
          created_at?: string;
          description?: string;
          id?: never;
          jlpt_level?: Database["public"]["Enums"]["jlpt_level"];
          published_at?: string | null;
          scoring?: NonNullable<Json>;
          sections?: NonNullable<Json>;
          slug?: string;
          status?: Database["public"]["Enums"]["content_status"];
          title?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      passages: {
        Row: {
          ai_meta: NonNullable<Json>;
          audio_path: string | null;
          body: NonNullable<Json>;
          created_at: string;
          estimated_minutes: number;
          format: string;
          id: number;
          jlpt_level: Database["public"]["Enums"]["jlpt_level"];
          kind: Database["public"]["Enums"]["passage_kind"];
          license: string;
          position: number;
          published_at: string | null;
          slug: string;
          source: string;
          status: Database["public"]["Enums"]["content_status"];
          title: string;
          topic: string | null;
          translation_vi: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          ai_meta?: NonNullable<Json>;
          audio_path?: string | null;
          body?: NonNullable<Json>;
          created_at?: string;
          estimated_minutes?: number;
          format?: string;
          id?: never;
          jlpt_level: Database["public"]["Enums"]["jlpt_level"];
          kind: Database["public"]["Enums"]["passage_kind"];
          license?: string;
          position?: number;
          published_at?: string | null;
          slug: string;
          source?: string;
          status?: Database["public"]["Enums"]["content_status"];
          title: string;
          topic?: string | null;
          translation_vi?: string;
          updated_at?: string;
        };
        Update: {
          ai_meta?: NonNullable<Json>;
          audio_path?: string | null;
          body?: NonNullable<Json>;
          created_at?: string;
          estimated_minutes?: number;
          format?: string;
          id?: never;
          jlpt_level?: Database["public"]["Enums"]["jlpt_level"];
          kind?: Database["public"]["Enums"]["passage_kind"];
          license?: string;
          position?: number;
          published_at?: string | null;
          slug?: string;
          source?: string;
          status?: Database["public"]["Enums"]["content_status"];
          title?: string;
          topic?: string | null;
          translation_vi?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          avatar_url: string | null;
          created_at: string;
          daily_goal_minutes: number;
          daily_new_cards: number;
          display_name: string | null;
          id: string;
          onboarded_at: string | null;
          show_furigana: boolean;
          speech_rate: number;
          target_level: Database["public"]["Enums"]["jlpt_level"] | null;
          timezone: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          avatar_url?: string | null;
          created_at?: string;
          daily_goal_minutes?: number;
          daily_new_cards?: number;
          display_name?: string | null;
          id: string;
          onboarded_at?: string | null;
          show_furigana?: boolean;
          speech_rate?: number;
          target_level?: Database["public"]["Enums"]["jlpt_level"] | null;
          timezone?: string;
          updated_at?: string;
        };
        Update: {
          avatar_url?: string | null;
          created_at?: string;
          daily_goal_minutes?: number;
          daily_new_cards?: number;
          display_name?: string | null;
          id?: string;
          onboarded_at?: string | null;
          show_furigana?: boolean;
          speech_rate?: number;
          target_level?: Database["public"]["Enums"]["jlpt_level"] | null;
          timezone?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      questions: {
        Row: {
          ai_meta: NonNullable<Json>;
          answer: number;
          audio_script: Json | null;
          created_at: string;
          explanation_vi: string;
          grammar_id: number | null;
          id: number;
          jlpt_level: Database["public"]["Enums"]["jlpt_level"];
          key: string | null;
          license: string;
          meta: NonNullable<Json>;
          mondai_type: string;
          options: NonNullable<Json>;
          passage_id: number | null;
          position: number;
          published_at: string | null;
          section: Database["public"]["Enums"]["question_section"];
          source: string;
          status: Database["public"]["Enums"]["content_status"];
          stem: string;
          updated_at: string;
          word_id: number | null;
        };
        ComputedFields: never;
        Insert: {
          ai_meta?: NonNullable<Json>;
          answer: number;
          audio_script?: Json | null;
          created_at?: string;
          explanation_vi?: string;
          grammar_id?: number | null;
          id?: never;
          jlpt_level: Database["public"]["Enums"]["jlpt_level"];
          key?: string | null;
          license?: string;
          meta?: NonNullable<Json>;
          mondai_type: string;
          options: NonNullable<Json>;
          passage_id?: number | null;
          position?: number;
          published_at?: string | null;
          section: Database["public"]["Enums"]["question_section"];
          source?: string;
          status?: Database["public"]["Enums"]["content_status"];
          stem: string;
          updated_at?: string;
          word_id?: number | null;
        };
        Update: {
          ai_meta?: NonNullable<Json>;
          answer?: number;
          audio_script?: Json | null;
          created_at?: string;
          explanation_vi?: string;
          grammar_id?: number | null;
          id?: never;
          jlpt_level?: Database["public"]["Enums"]["jlpt_level"];
          key?: string | null;
          license?: string;
          meta?: NonNullable<Json>;
          mondai_type?: string;
          options?: NonNullable<Json>;
          passage_id?: number | null;
          position?: number;
          published_at?: string | null;
          section?: Database["public"]["Enums"]["question_section"];
          source?: string;
          status?: Database["public"]["Enums"]["content_status"];
          stem?: string;
          updated_at?: string;
          word_id?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "questions_grammar_id_fkey";
            columns: ["grammar_id"];
            isOneToOne: false;
            referencedRelation: "grammar_points";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "questions_passage_id_fkey";
            columns: ["passage_id"];
            isOneToOne: false;
            referencedRelation: "passages";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "questions_word_id_fkey";
            columns: ["word_id"];
            isOneToOne: false;
            referencedRelation: "words";
            referencedColumns: ["id"];
          },
        ];
      };
      review_logs: {
        Row: {
          card_id: number;
          difficulty: number;
          due: string;
          duration_ms: number | null;
          elapsed_days: number;
          id: number;
          last_elapsed_days: number;
          learning_steps: number;
          rating: number;
          reviewed_at: string;
          scheduled_days: number;
          stability: number;
          state: number;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          card_id: number;
          difficulty: number;
          due: string;
          duration_ms?: number | null;
          elapsed_days: number;
          id?: never;
          last_elapsed_days: number;
          learning_steps?: number;
          rating: number;
          reviewed_at?: string;
          scheduled_days: number;
          stability: number;
          state: number;
          user_id: string;
        };
        Update: {
          card_id?: number;
          difficulty?: number;
          due?: string;
          duration_ms?: number | null;
          elapsed_days?: number;
          id?: never;
          last_elapsed_days?: number;
          learning_steps?: number;
          rating?: number;
          reviewed_at?: string;
          scheduled_days?: number;
          stability?: number;
          state?: number;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "review_logs_card_id_fkey";
            columns: ["card_id"];
            isOneToOne: false;
            referencedRelation: "srs_cards";
            referencedColumns: ["id"];
          },
        ];
      };
      srs_cards: {
        Row: {
          created_at: string;
          difficulty: number;
          due: string;
          elapsed_days: number;
          grammar_id: number | null;
          id: number;
          kanji: string | null;
          kind: Database["public"]["Enums"]["card_kind"];
          lapses: number;
          last_review: string | null;
          learning_steps: number;
          reps: number;
          scheduled_days: number;
          stability: number;
          state: number;
          suspended: boolean;
          user_id: string;
          word_id: number | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          difficulty?: number;
          due?: string;
          elapsed_days?: number;
          grammar_id?: number | null;
          id?: never;
          kanji?: string | null;
          kind?: Database["public"]["Enums"]["card_kind"];
          lapses?: number;
          last_review?: string | null;
          learning_steps?: number;
          reps?: number;
          scheduled_days?: number;
          stability?: number;
          state?: number;
          suspended?: boolean;
          user_id: string;
          word_id?: number | null;
        };
        Update: {
          created_at?: string;
          difficulty?: number;
          due?: string;
          elapsed_days?: number;
          grammar_id?: number | null;
          id?: never;
          kanji?: string | null;
          kind?: Database["public"]["Enums"]["card_kind"];
          lapses?: number;
          last_review?: string | null;
          learning_steps?: number;
          reps?: number;
          scheduled_days?: number;
          stability?: number;
          state?: number;
          suspended?: boolean;
          user_id?: string;
          word_id?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "srs_cards_grammar_id_fkey";
            columns: ["grammar_id"];
            isOneToOne: false;
            referencedRelation: "grammar_points";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "srs_cards_kanji_fkey";
            columns: ["kanji"];
            isOneToOne: false;
            referencedRelation: "kanji";
            referencedColumns: ["character"];
          },
          {
            foreignKeyName: "srs_cards_word_id_fkey";
            columns: ["word_id"];
            isOneToOne: false;
            referencedRelation: "words";
            referencedColumns: ["id"];
          },
        ];
      };
      user_badges: {
        Row: {
          badge: string;
          earned_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          badge: string;
          earned_at?: string;
          user_id: string;
        };
        Update: {
          badge?: string;
          earned_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      user_roles: {
        Row: {
          created_at: string;
          role: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          role?: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        Update: {
          created_at?: string;
          role?: Database["public"]["Enums"]["app_role"];
          user_id?: string;
        };
        Relationships: [];
      };
      word_kanji: {
        Row: {
          character: string;
          word_id: number;
        };
        ComputedFields: never;
        Insert: {
          character: string;
          word_id: number;
        };
        Update: {
          character?: string;
          word_id?: number;
        };
        Relationships: [
          {
            foreignKeyName: "word_kanji_character_fkey";
            columns: ["character"];
            isOneToOne: false;
            referencedRelation: "kanji";
            referencedColumns: ["character"];
          },
          {
            foreignKeyName: "word_kanji_word_id_fkey";
            columns: ["word_id"];
            isOneToOne: false;
            referencedRelation: "words";
            referencedColumns: ["id"];
          },
        ];
      };
      words: {
        Row: {
          ai_meta: NonNullable<Json>;
          created_at: string;
          examples: NonNullable<Json>;
          frequency_rank: number | null;
          han_viet: string | null;
          headword: string;
          id: number;
          is_common: boolean;
          jlpt_level: Database["public"]["Enums"]["jlpt_level"] | null;
          jmdict_id: number | null;
          license: string;
          meaning_en: string | null;
          meaning_vi: string | null;
          pos: string[];
          position: number;
          published_at: string | null;
          reading: string;
          romaji: string | null;
          search_text: string | null;
          senses: NonNullable<Json>;
          slug: string;
          source: string;
          status: Database["public"]["Enums"]["content_status"];
          topics: string[];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          ai_meta?: NonNullable<Json>;
          created_at?: string;
          examples?: NonNullable<Json>;
          frequency_rank?: number | null;
          han_viet?: string | null;
          headword: string;
          id?: never;
          is_common?: boolean;
          jlpt_level?: Database["public"]["Enums"]["jlpt_level"] | null;
          jmdict_id?: number | null;
          license?: string;
          meaning_en?: string | null;
          meaning_vi?: string | null;
          pos?: string[];
          position?: number;
          published_at?: string | null;
          reading: string;
          romaji?: string | null;
          search_text?: never;
          senses?: NonNullable<Json>;
          slug: string;
          source?: string;
          status?: Database["public"]["Enums"]["content_status"];
          topics?: string[];
          updated_at?: string;
        };
        Update: {
          ai_meta?: NonNullable<Json>;
          created_at?: string;
          examples?: NonNullable<Json>;
          frequency_rank?: number | null;
          han_viet?: string | null;
          headword?: string;
          id?: never;
          is_common?: boolean;
          jlpt_level?: Database["public"]["Enums"]["jlpt_level"] | null;
          jmdict_id?: number | null;
          license?: string;
          meaning_en?: string | null;
          meaning_vi?: string | null;
          pos?: string[];
          position?: number;
          published_at?: string | null;
          reading?: string;
          romaji?: string | null;
          search_text?: never;
          senses?: NonNullable<Json>;
          slug?: string;
          source?: string;
          status?: Database["public"]["Enums"]["content_status"];
          topics?: string[];
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      ai_record_answer: {
        Args: {
          p_answer: string;
          p_context_key: string;
          p_context_type: string;
          p_cost_usd: number;
          p_day: string;
          p_input_tokens: number;
          p_output_tokens: number;
          p_question: string;
          p_user_id: string;
        };
        Returns: undefined;
      };
      ai_release_request: {
        Args: { p_day: string; p_user_id: string };
        Returns: undefined;
      };
      ai_reserve_request: {
        Args: {
          p_daily_budget_usd: number;
          p_day: string;
          p_user_id: string;
          p_user_limit: number;
        };
        Returns: string;
      };
      complete_lesson: {
        Args: {
          p_correct: number;
          p_day: string;
          p_grammar_id: number;
          p_passage_id: number;
          p_score: number;
          p_user_id: string;
        };
        Returns: number;
      };
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean };
      is_editor: { Args: Record<PropertyKey, never>; Returns: boolean };
      record_activity: {
        Args: {
          p_correct?: number;
          p_count?: number;
          p_day: string;
          p_kind: string;
          p_seconds?: number;
          p_user_id: string;
        };
        Returns: number;
      };
      search_normalize: { Args: { input: string }; Returns: string };
      submit_mock_test: {
        Args: { p_attempt_id: string; p_day: string; p_user_id: string };
        Returns: Json;
      };
      submit_review: {
        Args: {
          p_card: Json;
          p_card_id: number;
          p_day: string;
          p_duration_ms: number;
          p_log: Json;
          p_rating: number;
          p_user_id: string;
        };
        Returns: number;
      };
    };
    Enums: {
      app_role: "user" | "editor" | "admin";
      card_kind: "recognition" | "recall";
      content_status:
        | "draft"
        | "ai_generated"
        | "flagged"
        | "reviewed"
        | "published"
        | "archived";
      jlpt_level: "N5" | "N4" | "N3" | "N2" | "N1";
      passage_kind: "reading" | "listening";
      question_section: "vocabulary" | "grammar" | "reading" | "listening";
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
      app_role: ["user", "editor", "admin"],
      card_kind: ["recognition", "recall"],
      content_status: [
        "draft",
        "ai_generated",
        "flagged",
        "reviewed",
        "published",
        "archived",
      ],
      jlpt_level: ["N5", "N4", "N3", "N2", "N1"],
      passage_kind: ["reading", "listening"],
      question_section: ["vocabulary", "grammar", "reading", "listening"],
    },
  },
} as const;
