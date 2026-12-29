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
      acionamento_agendamentos: {
        Row: {
          agendado_para: string
          created_at: string
          historico_data: NonNullable<Json>
          id: string
          max_sec: number
          min_sec: number
          status: string
          total_enviados: number
          total_erros: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          agendado_para: string
          created_at?: string
          historico_data: NonNullable<Json>
          id?: string
          max_sec?: number
          min_sec?: number
          status?: string
          total_enviados?: number
          total_erros?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          agendado_para?: string
          created_at?: string
          historico_data?: NonNullable<Json>
          id?: string
          max_sec?: number
          min_sec?: number
          status?: string
          total_enviados?: number
          total_erros?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      acionamento_telefone_cpf: {
        Row: {
          atualizado_em: string
          cpf: string
          origem: string
          telefone_sufixo: string
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          cpf: string
          origem?: string
          telefone_sufixo: string
        }
        Update: {
          atualizado_em?: string
          cpf?: string
          origem?: string
          telefone_sufixo?: string
        }
        Relationships: []
      }
      acordo_credor_auditoria: {
        Row: {
          acordo_id: string
          alterado_em: string
          alterado_por: string
          credor_anterior: string
          credor_novo: string
          id: string
        }
        ComputedFields: never
        Insert: {
          acordo_id: string
          alterado_em?: string
          alterado_por: string
          credor_anterior: string
          credor_novo: string
          id?: string
        }
        Update: {
          acordo_id?: string
          alterado_em?: string
          alterado_por?: string
          credor_anterior?: string
          credor_novo?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "acordo_credor_auditoria_acordo_id_fkey"
            columns: ["acordo_id"]
            isOneToOne: false
            referencedRelation: "acordos"
            referencedColumns: ["id"]
          },
        ]
      }
      acordo_operador_auditoria: {
        Row: {
          acordo_id: string
          alterado_por: string
          criado_em: string
          id: string
          operador_anterior: string | null
          operador_novo: string
        }
        ComputedFields: never
        Insert: {
          acordo_id: string
          alterado_por: string
          criado_em?: string
          id?: string
          operador_anterior?: string | null
          operador_novo: string
        }
        Update: {
          acordo_id?: string
          alterado_por?: string
          criado_em?: string
          id?: string
          operador_anterior?: string | null
          operador_novo?: string
        }
        Relationships: []
      }
      acordos: {
        Row: {
          atualizado_em: string
          boleto_enviado: boolean
          cliente_cpf: string | null
          cliente_nome: string
          cliente_telefone: string | null
          comissao_total: number
          criado_em: string
          data_primeiro_pagamento: string
          dias_atraso: number
          duplicado_verificado: boolean
          empresa: string
          id: string
          instancia_negociacao_id: string | null
          observacoes: string | null
          parcelas: number
          percentual_comissao: number
          status: string
          telefone_confirmado_em: string | null
          telefone_confirmado_por: string | null
          termo_formalizacao_metodo: string | null
          termo_formalizacao_status: string
          termo_formalizado_em: string | null
          termo_formalizado_por: string | null
          termo_meta_contato_id: string | null
          termo_meta_instancia_id: string | null
          ume_renegotiation_id: string | null
          user_id: string
          valor_parcela: number
          valor_total: number
          whatsapp_opt_in: boolean
          whatsapp_opt_in_em: string | null
          whatsapp_opt_in_origem: string | null
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          boleto_enviado?: boolean
          cliente_cpf?: string | null
          cliente_nome: string
          cliente_telefone?: string | null
          comissao_total: number
          criado_em?: string
          data_primeiro_pagamento: string
          dias_atraso: number
          duplicado_verificado?: boolean
          empresa?: string
          id?: string
          instancia_negociacao_id?: string | null
          observacoes?: string | null
          parcelas: number
          percentual_comissao: number
          status?: string
          telefone_confirmado_em?: string | null
          telefone_confirmado_por?: string | null
          termo_formalizacao_metodo?: string | null
          termo_formalizacao_status?: string
          termo_formalizado_em?: string | null
          termo_formalizado_por?: string | null
          termo_meta_contato_id?: string | null
          termo_meta_instancia_id?: string | null
          ume_renegotiation_id?: string | null
          user_id: string
          valor_parcela: number
          valor_total: number
          whatsapp_opt_in?: boolean
          whatsapp_opt_in_em?: string | null
          whatsapp_opt_in_origem?: string | null
        }
        Update: {
          atualizado_em?: string
          boleto_enviado?: boolean
          cliente_cpf?: string | null
          cliente_nome?: string
          cliente_telefone?: string | null
          comissao_total?: number
          criado_em?: string
          data_primeiro_pagamento?: string
          dias_atraso?: number
          duplicado_verificado?: boolean
          empresa?: string
          id?: string
          instancia_negociacao_id?: string | null
          observacoes?: string | null
          parcelas?: number
          percentual_comissao?: number
          status?: string
          telefone_confirmado_em?: string | null
          telefone_confirmado_por?: string | null
          termo_formalizacao_metodo?: string | null
          termo_formalizacao_status?: string
          termo_formalizado_em?: string | null
          termo_formalizado_por?: string | null
          termo_meta_contato_id?: string | null
          termo_meta_instancia_id?: string | null
          ume_renegotiation_id?: string | null
          user_id?: string
          valor_parcela?: number
          valor_total?: number
          whatsapp_opt_in?: boolean
          whatsapp_opt_in_em?: string | null
          whatsapp_opt_in_origem?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "acordos_instancia_negociacao_id_fkey"
            columns: ["instancia_negociacao_id"]
            isOneToOne: false
            referencedRelation: "user_whatsapp_instances"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "acordos_termo_meta_contato_id_fkey"
            columns: ["termo_meta_contato_id"]
            isOneToOne: false
            referencedRelation: "meta_whatsapp_contatos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "acordos_termo_meta_instancia_id_fkey"
            columns: ["termo_meta_instancia_id"]
            isOneToOne: false
            referencedRelation: "meta_whatsapp_instances"
            referencedColumns: ["id"]
          },
        ]
      }
      acordos_devedor: {
        Row: {
          cliente_nome: string | null
          cliente_telefone: string | null
          credor: string | null
          criado_em: string
          criado_por: string
          data_primeiro_vencimento: string
          devedor_cpf: string
          id: string
          num_parcelas: number
          observacoes: string | null
          status: string
          telefone_confirmado_em: string | null
          telefone_confirmado_por: string | null
          termo_formalizacao_metodo: string | null
          termo_formalizacao_status: string
          termo_formalizado_em: string | null
          termo_formalizado_por: string | null
          termo_meta_contato_id: string | null
          termo_meta_instancia_id: string | null
          valor_total: number
        }
        ComputedFields: never
        Insert: {
          cliente_nome?: string | null
          cliente_telefone?: string | null
          credor?: string | null
          criado_em?: string
          criado_por: string
          data_primeiro_vencimento: string
          devedor_cpf: string
          id?: string
          num_parcelas: number
          observacoes?: string | null
          status?: string
          telefone_confirmado_em?: string | null
          telefone_confirmado_por?: string | null
          termo_formalizacao_metodo?: string | null
          termo_formalizacao_status?: string
          termo_formalizado_em?: string | null
          termo_formalizado_por?: string | null
          termo_meta_contato_id?: string | null
          termo_meta_instancia_id?: string | null
          valor_total: number
        }
        Update: {
          cliente_nome?: string | null
          cliente_telefone?: string | null
          credor?: string | null
          criado_em?: string
          criado_por?: string
          data_primeiro_vencimento?: string
          devedor_cpf?: string
          id?: string
          num_parcelas?: number
          observacoes?: string | null
          status?: string
          telefone_confirmado_em?: string | null
          telefone_confirmado_por?: string | null
          termo_formalizacao_metodo?: string | null
          termo_formalizacao_status?: string
          termo_formalizado_em?: string | null
          termo_formalizado_por?: string | null
          termo_meta_contato_id?: string | null
          termo_meta_instancia_id?: string | null
          valor_total?: number
        }
        Relationships: [
          {
            foreignKeyName: "acordos_devedor_termo_meta_contato_id_fkey"
            columns: ["termo_meta_contato_id"]
            isOneToOne: false
            referencedRelation: "meta_whatsapp_contatos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "acordos_devedor_termo_meta_instancia_id_fkey"
            columns: ["termo_meta_instancia_id"]
            isOneToOne: false
            referencedRelation: "meta_whatsapp_instances"
            referencedColumns: ["id"]
          },
        ]
      }
      admin_notificacao_instancias: {
        Row: {
          ativa: boolean
          ativada_por: string | null
          atualizada_em: string
          criada_em: string
          instancia_id: string
        }
        ComputedFields: never
        Insert: {
          ativa?: boolean
          ativada_por?: string | null
          atualizada_em?: string
          criada_em?: string
          instancia_id: string
        }
        Update: {
          ativa?: boolean
          ativada_por?: string | null
          atualizada_em?: string
          criada_em?: string
          instancia_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "admin_notificacao_instancias_instancia_id_fkey"
            columns: ["instancia_id"]
            isOneToOne: true
            referencedRelation: "user_whatsapp_instances"
            referencedColumns: ["id"]
          },
        ]
      }
      admin_notificacao_instancias_auditoria: {
        Row: {
          alterada_em: string
          alterada_por: string | null
          ativa: boolean
          id: string
          instancia_id: string | null
        }
        ComputedFields: never
        Insert: {
          alterada_em?: string
          alterada_por?: string | null
          ativa: boolean
          id?: string
          instancia_id?: string | null
        }
        Update: {
          alterada_em?: string
          alterada_por?: string | null
          ativa?: boolean
          id?: string
          instancia_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "admin_notificacao_instancias_auditoria_instancia_id_fkey"
            columns: ["instancia_id"]
            isOneToOne: false
            referencedRelation: "user_whatsapp_instances"
            referencedColumns: ["id"]
          },
        ]
      }
      admin_notificacoes_config: {
        Row: {
          admin_phone: string
          created_at: string
          fila_processando_ate: string | null
          fila_processando_id: string | null
          id: number
          instancia_fixa_id: string | null
          instancia_notificacao_id: string | null
          instancia_reserva_id: string | null
          notificacoes_pausadas: boolean
          notificar_chip_desconectado: boolean
          notificar_chip_pausado: boolean
          notificar_proxies_faltando: boolean
          notificar_resumo_diario: boolean
          proxima_notificacao_em: string | null
          tipos_bloqueados: string[] | null
          tipos_permitidos: string[] | null
          ultima_instancia_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          admin_phone?: string
          created_at?: string
          fila_processando_ate?: string | null
          fila_processando_id?: string | null
          id?: number
          instancia_fixa_id?: string | null
          instancia_notificacao_id?: string | null
          instancia_reserva_id?: string | null
          notificacoes_pausadas?: boolean
          notificar_chip_desconectado?: boolean
          notificar_chip_pausado?: boolean
          notificar_proxies_faltando?: boolean
          notificar_resumo_diario?: boolean
          proxima_notificacao_em?: string | null
          tipos_bloqueados?: string[] | null
          tipos_permitidos?: string[] | null
          ultima_instancia_id?: string | null
          updated_at?: string
        }
        Update: {
          admin_phone?: string
          created_at?: string
          fila_processando_ate?: string | null
          fila_processando_id?: string | null
          id?: number
          instancia_fixa_id?: string | null
          instancia_notificacao_id?: string | null
          instancia_reserva_id?: string | null
          notificacoes_pausadas?: boolean
          notificar_chip_desconectado?: boolean
          notificar_chip_pausado?: boolean
          notificar_proxies_faltando?: boolean
          notificar_resumo_diario?: boolean
          proxima_notificacao_em?: string | null
          tipos_bloqueados?: string[] | null
          tipos_permitidos?: string[] | null
          ultima_instancia_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "admin_notificacoes_config_fila_processando_id_fkey"
            columns: ["fila_processando_id"]
            isOneToOne: false
            referencedRelation: "admin_notificacoes_fila"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "admin_notificacoes_config_instancia_notificacao_id_fkey"
            columns: ["instancia_notificacao_id"]
            isOneToOne: false
            referencedRelation: "user_whatsapp_instances"
            referencedColumns: ["id"]
          },
        ]
      }
      admin_notificacoes_fila: {
        Row: {
          agendada_para: string
          chave_idempotencia: string | null
          criada_em: string
          destinatario: string
          erro_detalhe: string | null
          fallback: boolean
          id: string
          instancia_envio_id: string | null
          mensagem: string
          processada_em: string | null
          status: string
          tentativas: number
          tipo: string
        }
        ComputedFields: never
        Insert: {
          agendada_para: string
          chave_idempotencia?: string | null
          criada_em?: string
          destinatario: string
          erro_detalhe?: string | null
          fallback?: boolean
          id?: string
          instancia_envio_id?: string | null
          mensagem: string
          processada_em?: string | null
          status?: string
          tentativas?: number
          tipo: string
        }
        Update: {
          agendada_para?: string
          chave_idempotencia?: string | null
          criada_em?: string
          destinatario?: string
          erro_detalhe?: string | null
          fallback?: boolean
          id?: string
          instancia_envio_id?: string | null
          mensagem?: string
          processada_em?: string | null
          status?: string
          tentativas?: number
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "admin_notificacoes_fila_instancia_envio_id_fkey"
            columns: ["instancia_envio_id"]
            isOneToOne: false
            referencedRelation: "user_whatsapp_instances"
            referencedColumns: ["id"]
          },
        ]
      }
      admin_notificacoes_log: {
        Row: {
          chave_idempotencia: string | null
          enviado_em: string
          erro_detalhe: string | null
          id: string
          instancia_envio_id: string | null
          mensagem: string
          status: string
          tipo: string
        }
        ComputedFields: never
        Insert: {
          chave_idempotencia?: string | null
          enviado_em?: string
          erro_detalhe?: string | null
          id?: string
          instancia_envio_id?: string | null
          mensagem: string
          status?: string
          tipo: string
        }
        Update: {
          chave_idempotencia?: string | null
          enviado_em?: string
          erro_detalhe?: string | null
          id?: string
          instancia_envio_id?: string | null
          mensagem?: string
          status?: string
          tipo?: string
        }
        Relationships: []
      }
      ai_alerts_sent: {
        Row: {
          alert_type: string
          created_at: string
          data: string
          function_name: string | null
          id: string
          payload: Json | null
          phone: string | null
        }
        ComputedFields: never
        Insert: {
          alert_type: string
          created_at?: string
          data?: string
          function_name?: string | null
          id?: string
          payload?: Json | null
          phone?: string | null
        }
        Update: {
          alert_type?: string
          created_at?: string
          data?: string
          function_name?: string | null
          id?: string
          payload?: Json | null
          phone?: string | null
        }
        Relationships: []
      }
      ai_budget_config: {
        Row: {
          alert_phone: string
          alert_threshold_pct: number
          auto_block_on_limit: boolean
          daily_limit_calls: number
          daily_limit_chars: number
          hourly_limit_calls: number
          id: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          alert_phone?: string
          alert_threshold_pct?: number
          auto_block_on_limit?: boolean
          daily_limit_calls?: number
          daily_limit_chars?: number
          hourly_limit_calls?: number
          id?: number
          updated_at?: string
        }
        Update: {
          alert_phone?: string
          alert_threshold_pct?: number
          auto_block_on_limit?: boolean
          daily_limit_calls?: number
          daily_limit_chars?: number
          hourly_limit_calls?: number
          id?: number
          updated_at?: string
        }
        Relationships: []
      }
      ai_daily_snapshot: {
        Row: {
          blocked_calls: number
          by_function: Json | null
          data: string
          top_function: string | null
          total_calls: number
          total_chars: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          blocked_calls?: number
          by_function?: Json | null
          data?: string
          top_function?: string | null
          total_calls?: number
          total_chars?: number
          updated_at?: string
        }
        Update: {
          blocked_calls?: number
          by_function?: Json | null
          data?: string
          top_function?: string | null
          total_calls?: number
          total_chars?: number
          updated_at?: string
        }
        Relationships: []
      }
      ai_function_limits: {
        Row: {
          daily_limit: number
          enabled: boolean
          function_name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          daily_limit?: number
          enabled?: boolean
          function_name: string
          updated_at?: string
        }
        Update: {
          daily_limit?: number
          enabled?: boolean
          function_name?: string
          updated_at?: string
        }
        Relationships: []
      }
      ai_usage_log: {
        Row: {
          created_at: string
          error: string | null
          function_name: string
          id: string
          model: string | null
          prompt_chars: number | null
          status: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error?: string | null
          function_name: string
          id?: string
          model?: string | null
          prompt_chars?: number | null
          status?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string
          error?: string | null
          function_name?: string
          id?: string
          model?: string | null
          prompt_chars?: number | null
          status?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      alerta_promo_config: {
        Row: {
          afiliado_parametros: string | null
          apify_teto_mensal: number
          aprovacao_manual: boolean
          ativo: boolean
          buscas: string[]
          desconto_minimo: number
          grupo_jid: string | null
          grupo_nome: string | null
          id: number
          instance_id: string | null
          max_posts_dia: number
          preco_maximo: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          afiliado_parametros?: string | null
          apify_teto_mensal?: number
          aprovacao_manual?: boolean
          ativo?: boolean
          buscas?: string[]
          desconto_minimo?: number
          grupo_jid?: string | null
          grupo_nome?: string | null
          id?: number
          instance_id?: string | null
          max_posts_dia?: number
          preco_maximo?: number | null
          updated_at?: string
        }
        Update: {
          afiliado_parametros?: string | null
          apify_teto_mensal?: number
          aprovacao_manual?: boolean
          ativo?: boolean
          buscas?: string[]
          desconto_minimo?: number
          grupo_jid?: string | null
          grupo_nome?: string | null
          id?: number
          instance_id?: string | null
          max_posts_dia?: number
          preco_maximo?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      alerta_promo_execucoes: {
        Row: {
          chave: string
          created_at: string
          custo_reservado: number
          dataset_id: string | null
          detalhe: string | null
          estado: string
          id: string
          produto_id: string | null
          run_id: string | null
          tipo: string
        }
        ComputedFields: never
        Insert: {
          chave: string
          created_at?: string
          custo_reservado?: number
          dataset_id?: string | null
          detalhe?: string | null
          estado?: string
          id?: string
          produto_id?: string | null
          run_id?: string | null
          tipo: string
        }
        Update: {
          chave?: string
          created_at?: string
          custo_reservado?: number
          dataset_id?: string | null
          detalhe?: string | null
          estado?: string
          id?: string
          produto_id?: string | null
          run_id?: string | null
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "alerta_promo_execucoes_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "alerta_promo_produtos"
            referencedColumns: ["id"]
          },
        ]
      }
      alerta_promo_ml_token: {
        Row: {
          access_token: string | null
          client_id: string | null
          client_secret: string | null
          credenciais_em: string | null
          expira_em: string | null
          id: number
          redirect_uri: string | null
          refresh_token: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          access_token?: string | null
          client_id?: string | null
          client_secret?: string | null
          credenciais_em?: string | null
          expira_em?: string | null
          id?: number
          redirect_uri?: string | null
          refresh_token?: string | null
          updated_at?: string
        }
        Update: {
          access_token?: string | null
          client_id?: string | null
          client_secret?: string | null
          credenciais_em?: string | null
          expira_em?: string | null
          id?: number
          redirect_uri?: string | null
          refresh_token?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      alerta_promo_produtos: {
        Row: {
          busca: string | null
          created_at: string
          desconto: number | null
          erro: string | null
          frete_gratis: boolean | null
          full_envio: boolean | null
          id: string
          imagem: string | null
          link_afiliado: string | null
          mensagem: string | null
          ml_id: string
          permalink: string
          postado_em: string | null
          preco: number
          preco_original: number | null
          status: string
          titulo: string
        }
        ComputedFields: never
        Insert: {
          busca?: string | null
          created_at?: string
          desconto?: number | null
          erro?: string | null
          frete_gratis?: boolean | null
          full_envio?: boolean | null
          id?: string
          imagem?: string | null
          link_afiliado?: string | null
          mensagem?: string | null
          ml_id: string
          permalink: string
          postado_em?: string | null
          preco: number
          preco_original?: number | null
          status?: string
          titulo: string
        }
        Update: {
          busca?: string | null
          created_at?: string
          desconto?: number | null
          erro?: string | null
          frete_gratis?: boolean | null
          full_envio?: boolean | null
          id?: string
          imagem?: string | null
          link_afiliado?: string | null
          mensagem?: string | null
          ml_id?: string
          permalink?: string
          postado_em?: string | null
          preco?: number
          preco_original?: number | null
          status?: string
          titulo?: string
        }
        Relationships: []
      }
      apify_uso_mensal: {
        Row: {
          alerta_percentual: number
          created_at: string
          limite: number
          mes_referencia: string
          total_chamadas: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          alerta_percentual?: number
          created_at?: string
          limite?: number
          mes_referencia: string
          total_chamadas?: number
          updated_at?: string
        }
        Update: {
          alerta_percentual?: number
          created_at?: string
          limite?: number
          mes_referencia?: string
          total_chamadas?: number
          updated_at?: string
        }
        Relationships: []
      }
      aquecimento_autosave_config: {
        Row: {
          ancora_probability: number
          ativo: boolean
          atualizado_em: string
          atualizado_por: string | null
          id: number
        }
        ComputedFields: never
        Insert: {
          ancora_probability?: number
          ativo?: boolean
          atualizado_em?: string
          atualizado_por?: string | null
          id?: number
        }
        Update: {
          ancora_probability?: number
          ativo?: boolean
          atualizado_em?: string
          atualizado_por?: string | null
          id?: number
        }
        Relationships: []
      }
      aquecimento_contatos_autosave: {
        Row: {
          ativo: boolean
          atualizado_em: string
          criado_em: string
          id: string
          nome: string | null
          numero: string
          respondeu_ultima: boolean
          total_respostas: number
          total_usos: number
          ultimo_uso_em: string | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          atualizado_em?: string
          criado_em?: string
          id?: string
          nome?: string | null
          numero: string
          respondeu_ultima?: boolean
          total_respostas?: number
          total_usos?: number
          ultimo_uso_em?: string | null
        }
        Update: {
          ativo?: boolean
          atualizado_em?: string
          criado_em?: string
          id?: string
          nome?: string | null
          numero?: string
          respondeu_ultima?: boolean
          total_respostas?: number
          total_usos?: number
          ultimo_uso_em?: string | null
        }
        Relationships: []
      }
      aquecimento_envios_autosave: {
        Row: {
          contato_id: string | null
          enviado_em: string
          erro_detalhe: string | null
          id: string
          instancia_id: string
          mensagem_enviada: string
          numero_destino: string | null
          origem: string | null
          respondeu: boolean
          resposta_em: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          contato_id?: string | null
          enviado_em?: string
          erro_detalhe?: string | null
          id?: string
          instancia_id: string
          mensagem_enviada: string
          numero_destino?: string | null
          origem?: string | null
          respondeu?: boolean
          resposta_em?: string | null
          status?: string
        }
        Update: {
          contato_id?: string | null
          enviado_em?: string
          erro_detalhe?: string | null
          id?: string
          instancia_id?: string
          mensagem_enviada?: string
          numero_destino?: string | null
          origem?: string | null
          respondeu?: boolean
          resposta_em?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "aquecimento_envios_autosave_contato_id_fkey"
            columns: ["contato_id"]
            isOneToOne: false
            referencedRelation: "aquecimento_contatos_autosave"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "aquecimento_envios_autosave_instancia_id_fkey"
            columns: ["instancia_id"]
            isOneToOne: false
            referencedRelation: "user_whatsapp_instances"
            referencedColumns: ["id"]
          },
        ]
      }
      aquecimento_nicho_score: {
        Row: {
          atualizado_em: string
          bloqueado: boolean
          cidade: string
          envios: number
          id: string
          nicho: string
          reclamacoes: number
          respostas: number
          respostas_rapidas: number
          score: number
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          bloqueado?: boolean
          cidade?: string
          envios?: number
          id?: string
          nicho: string
          reclamacoes?: number
          respostas?: number
          respostas_rapidas?: number
          score?: number
        }
        Update: {
          atualizado_em?: string
          bloqueado?: boolean
          cidade?: string
          envios?: number
          id?: string
          nicho?: string
          reclamacoes?: number
          respostas?: number
          respostas_rapidas?: number
          score?: number
        }
        Relationships: []
      }
      aquecimento_notificacoes: {
        Row: {
          criado_em: string
          id: string
          instancia_id: string | null
          lida: boolean
          mensagem: string
          tipo: string
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          id?: string
          instancia_id?: string | null
          lida?: boolean
          mensagem: string
          tipo: string
        }
        Update: {
          criado_em?: string
          id?: string
          instancia_id?: string | null
          lida?: boolean
          mensagem?: string
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "aquecimento_notificacoes_instancia_id_fkey"
            columns: ["instancia_id"]
            isOneToOne: false
            referencedRelation: "user_whatsapp_instances"
            referencedColumns: ["id"]
          },
        ]
      }
      atividade_inatividade: {
        Row: {
          created_at: string
          data: string
          duracao_seg: number | null
          fim: string | null
          id: string
          inicio: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data: string
          duracao_seg?: number | null
          fim?: string | null
          id?: string
          inicio: string
          user_id: string
        }
        Update: {
          created_at?: string
          data?: string
          duracao_seg?: number | null
          fim?: string | null
          id?: string
          inicio?: string
          user_id?: string
        }
        Relationships: []
      }
      atividade_presenca: {
        Row: {
          inativo_desde: string | null
          pagina: string | null
          status: Database["public"]["Enums"]["presenca_status"]
          ultima_interacao: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          inativo_desde?: string | null
          pagina?: string | null
          status?: Database["public"]["Enums"]["presenca_status"]
          ultima_interacao?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          inativo_desde?: string | null
          pagina?: string | null
          status?: Database["public"]["Enums"]["presenca_status"]
          ultima_interacao?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      auditoria_divergencias: {
        Row: {
          acordo_id: string | null
          arquivo_nome: string
          cpf_planilha: string
          criado_em: string
          data_planilha: string | null
          data_sistema: string | null
          id: string
          nome_planilha: string | null
          nome_sistema: string | null
          pagamento_id: string | null
          parcela_planilha: number | null
          parcela_sistema: number | null
          receita_planilha: number | null
          receita_sistema: number | null
          resolvido: boolean | null
          resolvido_em: string | null
          tipo_divergencia: string
          user_id: string
          valor_planilha: number | null
          valor_sistema: number | null
        }
        ComputedFields: never
        Insert: {
          acordo_id?: string | null
          arquivo_nome: string
          cpf_planilha: string
          criado_em?: string
          data_planilha?: string | null
          data_sistema?: string | null
          id?: string
          nome_planilha?: string | null
          nome_sistema?: string | null
          pagamento_id?: string | null
          parcela_planilha?: number | null
          parcela_sistema?: number | null
          receita_planilha?: number | null
          receita_sistema?: number | null
          resolvido?: boolean | null
          resolvido_em?: string | null
          tipo_divergencia: string
          user_id: string
          valor_planilha?: number | null
          valor_sistema?: number | null
        }
        Update: {
          acordo_id?: string | null
          arquivo_nome?: string
          cpf_planilha?: string
          criado_em?: string
          data_planilha?: string | null
          data_sistema?: string | null
          id?: string
          nome_planilha?: string | null
          nome_sistema?: string | null
          pagamento_id?: string | null
          parcela_planilha?: number | null
          parcela_sistema?: number | null
          receita_planilha?: number | null
          receita_sistema?: number | null
          resolvido?: boolean | null
          resolvido_em?: string | null
          tipo_divergencia?: string
          user_id?: string
          valor_planilha?: number | null
          valor_sistema?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "auditoria_divergencias_acordo_id_fkey"
            columns: ["acordo_id"]
            isOneToOne: false
            referencedRelation: "acordos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "auditoria_divergencias_pagamento_id_fkey"
            columns: ["pagamento_id"]
            isOneToOne: false
            referencedRelation: "pagamentos"
            referencedColumns: ["id"]
          },
        ]
      }
      automacao_comandos: {
        Row: {
          acao: string
          criado_em: string
          erro: string | null
          executado_em: string | null
          id: string
          parametros: NonNullable<Json>
          resultado: Json | null
          status: string
          tempo_execucao_ms: number | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          acao: string
          criado_em?: string
          erro?: string | null
          executado_em?: string | null
          id?: string
          parametros?: NonNullable<Json>
          resultado?: Json | null
          status?: string
          tempo_execucao_ms?: number | null
          user_id: string
        }
        Update: {
          acao?: string
          criado_em?: string
          erro?: string | null
          executado_em?: string | null
          id?: string
          parametros?: NonNullable<Json>
          resultado?: Json | null
          status?: string
          tempo_execucao_ms?: number | null
          user_id?: string
        }
        Relationships: []
      }
      automacao_config: {
        Row: {
          atualizado_em: string
          cobmais_email: string
          cobmais_senha: string
          criado_em: string
          id: string
          server_url: string
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          cobmais_email?: string
          cobmais_senha?: string
          criado_em?: string
          id?: string
          server_url?: string
          status?: string
          user_id: string
        }
        Update: {
          atualizado_em?: string
          cobmais_email?: string
          cobmais_senha?: string
          criado_em?: string
          id?: string
          server_url?: string
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      automacao_logs: {
        Row: {
          comando_id: string | null
          criado_em: string
          detalhes: Json | null
          id: string
          mensagem: string
          tipo: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          comando_id?: string | null
          criado_em?: string
          detalhes?: Json | null
          id?: string
          mensagem?: string
          tipo?: string
          user_id: string
        }
        Update: {
          comando_id?: string | null
          criado_em?: string
          detalhes?: Json | null
          id?: string
          mensagem?: string
          tipo?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "automacao_logs_comando_id_fkey"
            columns: ["comando_id"]
            isOneToOne: false
            referencedRelation: "automacao_comandos"
            referencedColumns: ["id"]
          },
        ]
      }
      benchmark_links: {
        Row: {
          acessos: number
          ativo: boolean
          criado_em: string
          criado_por: string | null
          id: string
          titulo: string
          token: string
          ultimo_acesso: string | null
        }
        ComputedFields: never
        Insert: {
          acessos?: number
          ativo?: boolean
          criado_em?: string
          criado_por?: string | null
          id?: string
          titulo?: string
          token?: string
          ultimo_acesso?: string | null
        }
        Update: {
          acessos?: number
          ativo?: boolean
          criado_em?: string
          criado_por?: string | null
          id?: string
          titulo?: string
          token?: string
          ultimo_acesso?: string | null
        }
        Relationships: []
      }
      benchmark_respostas_mensal: {
        Row: {
          atualizado_em: string
          mes: string
          responderam: number
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          mes: string
          responderam?: number
        }
        Update: {
          atualizado_em?: string
          mes?: string
          responderam?: number
        }
        Relationships: []
      }
      carteira_telefones_extra: {
        Row: {
          cpf: string
          criado_em: string
          origem: string
          telefone: string
        }
        ComputedFields: never
        Insert: {
          cpf: string
          criado_em?: string
          origem?: string
          telefone: string
        }
        Update: {
          cpf?: string
          criado_em?: string
          origem?: string
          telefone?: string
        }
        Relationships: []
      }
      certificado_casa_dados_credencial: {
        Row: {
          chave_cifrada: string
          id: number
          iv: string
          sufixo: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          chave_cifrada: string
          id?: number
          iv: string
          sufixo: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          chave_cifrada?: string
          id?: number
          iv?: string
          sufixo?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      certificado_coleta_log: {
        Row: {
          created_at: string
          data_referencia: string | null
          duplicados: number
          encontrados: number
          erro: string | null
          id: string
          janela: number | null
          manual: boolean
          novos: number
          sem_telefone: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data_referencia?: string | null
          duplicados?: number
          encontrados?: number
          erro?: string | null
          id?: string
          janela?: number | null
          manual?: boolean
          novos?: number
          sem_telefone?: number
        }
        Update: {
          created_at?: string
          data_referencia?: string | null
          duplicados?: number
          encontrados?: number
          erro?: string | null
          id?: string
          janela?: number | null
          manual?: boolean
          novos?: number
          sem_telefone?: number
        }
        Relationships: []
      }
      certificado_config: {
        Row: {
          cnaes: string[]
          created_at: string
          hora_execucao: number
          id: string
          janelas_dias: number[]
          limite_diario: number
          meta_bm_id: string | null
          modo_teste_casa_dados: boolean
          motor_ativo: boolean
          prospeccao_ativa: boolean
          prospeccao_instancia_ids: string[]
          prospeccao_pausada_motivo: string | null
          prospeccao_ultima_execucao: string | null
          somente_celular: boolean
          somente_mei: boolean
          template_idioma: string
          template_nome: string | null
          total_coletado: number
          ufs: string[]
          ultima_execucao: string | null
          ultimo_rr_indice: number
          ultimo_status: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cnaes?: string[]
          created_at?: string
          hora_execucao?: number
          id?: string
          janelas_dias?: number[]
          limite_diario?: number
          meta_bm_id?: string | null
          modo_teste_casa_dados?: boolean
          motor_ativo?: boolean
          prospeccao_ativa?: boolean
          prospeccao_instancia_ids?: string[]
          prospeccao_pausada_motivo?: string | null
          prospeccao_ultima_execucao?: string | null
          somente_celular?: boolean
          somente_mei?: boolean
          template_idioma?: string
          template_nome?: string | null
          total_coletado?: number
          ufs?: string[]
          ultima_execucao?: string | null
          ultimo_rr_indice?: number
          ultimo_status?: string | null
          updated_at?: string
        }
        Update: {
          cnaes?: string[]
          created_at?: string
          hora_execucao?: number
          id?: string
          janelas_dias?: number[]
          limite_diario?: number
          meta_bm_id?: string | null
          modo_teste_casa_dados?: boolean
          motor_ativo?: boolean
          prospeccao_ativa?: boolean
          prospeccao_instancia_ids?: string[]
          prospeccao_pausada_motivo?: string | null
          prospeccao_ultima_execucao?: string | null
          somente_celular?: boolean
          somente_mei?: boolean
          template_idioma?: string
          template_nome?: string | null
          total_coletado?: number
          ufs?: string[]
          ultima_execucao?: string | null
          ultimo_rr_indice?: number
          ultimo_status?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "certificado_config_meta_bm_id_fkey"
            columns: ["meta_bm_id"]
            isOneToOne: false
            referencedRelation: "meta_business_managers"
            referencedColumns: ["id"]
          },
        ]
      }
      certificado_leads: {
        Row: {
          cnae: string | null
          cnae_descricao: string | null
          cnpj: string
          created_at: string
          data_abertura: string | null
          dias_desde_abertura: number | null
          email: string | null
          id: string
          mei: boolean | null
          municipio: string | null
          nome_fantasia: string | null
          observacao: string | null
          origem_janela: number | null
          porte: string | null
          preparacao_id: string | null
          razao_social: string | null
          situacao: string
          telefone_principal: string | null
          telefones: NonNullable<Json>
          uf: string | null
          updated_at: string
          whatsapp_instancia_id: string | null
          whatsapp_status: string
          whatsapp_verificado_em: string | null
        }
        ComputedFields: never
        Insert: {
          cnae?: string | null
          cnae_descricao?: string | null
          cnpj: string
          created_at?: string
          data_abertura?: string | null
          dias_desde_abertura?: number | null
          email?: string | null
          id?: string
          mei?: boolean | null
          municipio?: string | null
          nome_fantasia?: string | null
          observacao?: string | null
          origem_janela?: number | null
          porte?: string | null
          preparacao_id?: string | null
          razao_social?: string | null
          situacao?: string
          telefone_principal?: string | null
          telefones?: NonNullable<Json>
          uf?: string | null
          updated_at?: string
          whatsapp_instancia_id?: string | null
          whatsapp_status?: string
          whatsapp_verificado_em?: string | null
        }
        Update: {
          cnae?: string | null
          cnae_descricao?: string | null
          cnpj?: string
          created_at?: string
          data_abertura?: string | null
          dias_desde_abertura?: number | null
          email?: string | null
          id?: string
          mei?: boolean | null
          municipio?: string | null
          nome_fantasia?: string | null
          observacao?: string | null
          origem_janela?: number | null
          porte?: string | null
          preparacao_id?: string | null
          razao_social?: string | null
          situacao?: string
          telefone_principal?: string | null
          telefones?: NonNullable<Json>
          uf?: string | null
          updated_at?: string
          whatsapp_instancia_id?: string | null
          whatsapp_status?: string
          whatsapp_verificado_em?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "certificado_leads_whatsapp_instancia_id_fkey"
            columns: ["whatsapp_instancia_id"]
            isOneToOne: false
            referencedRelation: "user_whatsapp_instances"
            referencedColumns: ["id"]
          },
        ]
      }
      certificado_prospeccao_envios: {
        Row: {
          bm_id: string
          entregue_em: string | null
          enviado_em: string | null
          erro: string | null
          id: string
          instancia_id: string | null
          interesse_confirmado: boolean
          job_id: string | null
          job_item_id: string | null
          lead_id: string
          lido_em: string | null
          reservado_em: string
          respondido_em: string | null
          resposta_classificacao: string | null
          resposta_texto: string | null
          status: string
          template_idioma: string
          template_nome: string
          transferido_humano: boolean
          updated_at: string
          wa_message_id: string | null
        }
        ComputedFields: never
        Insert: {
          bm_id: string
          entregue_em?: string | null
          enviado_em?: string | null
          erro?: string | null
          id?: string
          instancia_id?: string | null
          interesse_confirmado?: boolean
          job_id?: string | null
          job_item_id?: string | null
          lead_id: string
          lido_em?: string | null
          reservado_em?: string
          respondido_em?: string | null
          resposta_classificacao?: string | null
          resposta_texto?: string | null
          status?: string
          template_idioma?: string
          template_nome: string
          transferido_humano?: boolean
          updated_at?: string
          wa_message_id?: string | null
        }
        Update: {
          bm_id?: string
          entregue_em?: string | null
          enviado_em?: string | null
          erro?: string | null
          id?: string
          instancia_id?: string | null
          interesse_confirmado?: boolean
          job_id?: string | null
          job_item_id?: string | null
          lead_id?: string
          lido_em?: string | null
          reservado_em?: string
          respondido_em?: string | null
          resposta_classificacao?: string | null
          resposta_texto?: string | null
          status?: string
          template_idioma?: string
          template_nome?: string
          transferido_humano?: boolean
          updated_at?: string
          wa_message_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "certificado_prospeccao_envios_bm_id_fkey"
            columns: ["bm_id"]
            isOneToOne: false
            referencedRelation: "meta_business_managers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "certificado_prospeccao_envios_instancia_id_fkey"
            columns: ["instancia_id"]
            isOneToOne: false
            referencedRelation: "meta_whatsapp_instances"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "certificado_prospeccao_envios_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "envio_meta_job"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "certificado_prospeccao_envios_job_item_id_fkey"
            columns: ["job_item_id"]
            isOneToOne: false
            referencedRelation: "envio_meta_job_item"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "certificado_prospeccao_envios_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "certificado_leads"
            referencedColumns: ["id"]
          },
        ]
      }
      certificado_prospeccao_preparacoes: {
        Row: {
          bm_id: string
          cnpjs_consultados: number
          concluido_em: string | null
          confirmados_whatsapp: number
          created_at: string
          data_alvo: string
          erro: string | null
          id: string
          instancia_ids: string[]
          janela: number
          job_id: string | null
          leads_novos: number
          lease_ate: string | null
          numeros_verificados: number
          pagina_atual: number
          quantidade_alvo: number
          solicitante_id: string
          status: string
          template_idioma: string
          template_nome: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bm_id: string
          cnpjs_consultados?: number
          concluido_em?: string | null
          confirmados_whatsapp?: number
          created_at?: string
          data_alvo: string
          erro?: string | null
          id?: string
          instancia_ids: string[]
          janela: number
          job_id?: string | null
          leads_novos?: number
          lease_ate?: string | null
          numeros_verificados?: number
          pagina_atual?: number
          quantidade_alvo: number
          solicitante_id: string
          status?: string
          template_idioma?: string
          template_nome: string
          updated_at?: string
        }
        Update: {
          bm_id?: string
          cnpjs_consultados?: number
          concluido_em?: string | null
          confirmados_whatsapp?: number
          created_at?: string
          data_alvo?: string
          erro?: string | null
          id?: string
          instancia_ids?: string[]
          janela?: number
          job_id?: string | null
          leads_novos?: number
          lease_ate?: string | null
          numeros_verificados?: number
          pagina_atual?: number
          quantidade_alvo?: number
          solicitante_id?: string
          status?: string
          template_idioma?: string
          template_nome?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "certificado_prospeccao_preparacoes_bm_id_fkey"
            columns: ["bm_id"]
            isOneToOne: false
            referencedRelation: "meta_business_managers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "certificado_prospeccao_preparacoes_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "envio_meta_job"
            referencedColumns: ["id"]
          },
        ]
      }
      certificado_prospeccao_templates: {
        Row: {
          ativo: boolean
          created_at: string
          id: string
          template_mestre_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          id?: string
          template_mestre_id: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          id?: string
          template_mestre_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "certificado_prospeccao_templates_template_mestre_id_fkey"
            columns: ["template_mestre_id"]
            isOneToOne: true
            referencedRelation: "meta_templates_mestre"
            referencedColumns: ["id"]
          },
        ]
      }
      certificado_uazapi_verificadoras: {
        Row: {
          ativa: boolean
          created_at: string
          instancia_id: string
          selecionada_por: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativa?: boolean
          created_at?: string
          instancia_id: string
          selecionada_por?: string | null
          updated_at?: string
        }
        Update: {
          ativa?: boolean
          created_at?: string
          instancia_id?: string
          selecionada_por?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "certificado_uazapi_verificadoras_instancia_id_fkey"
            columns: ["instancia_id"]
            isOneToOne: true
            referencedRelation: "user_whatsapp_instances"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_ia_mensagens: {
        Row: {
          content: string
          criado_em: string
          id: string
          image: string | null
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          criado_em?: string
          id?: string
          image?: string | null
          role: string
          user_id: string
        }
        Update: {
          content?: string
          criado_em?: string
          id?: string
          image?: string | null
          role?: string
          user_id?: string
        }
        Relationships: []
      }
      chatbot_config: {
        Row: {
          ativo: boolean
          atualizado_em: string
          atualizado_por: string | null
          id: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          atualizado_em?: string
          atualizado_por?: string | null
          id?: string
        }
        Update: {
          ativo?: boolean
          atualizado_em?: string
          atualizado_por?: string | null
          id?: string
        }
        Relationships: []
      }
      chatbot_conversas: {
        Row: {
          atualizado_em: string
          criado_em: string
          dados: Json | null
          etapa: string
          id: string
          instance_token: string | null
          mensagens_pendentes: string[] | null
          server_url: string | null
          telefone: string
          ultimo_webhook_em: string | null
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          criado_em?: string
          dados?: Json | null
          etapa?: string
          id?: string
          instance_token?: string | null
          mensagens_pendentes?: string[] | null
          server_url?: string | null
          telefone: string
          ultimo_webhook_em?: string | null
        }
        Update: {
          atualizado_em?: string
          criado_em?: string
          dados?: Json | null
          etapa?: string
          id?: string
          instance_token?: string | null
          mensagens_pendentes?: string[] | null
          server_url?: string | null
          telefone?: string
          ultimo_webhook_em?: string | null
        }
        Relationships: []
      }
      chatbot_regras: {
        Row: {
          ativo: boolean | null
          atualizado_em: string | null
          criado_em: string | null
          gatilho: string
          id: string
          resposta: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean | null
          atualizado_em?: string | null
          criado_em?: string | null
          gatilho: string
          id?: string
          resposta: string
        }
        Update: {
          ativo?: boolean | null
          atualizado_em?: string | null
          criado_em?: string | null
          gatilho?: string
          id?: string
          resposta?: string
        }
        Relationships: []
      }
      chatbot_templates: {
        Row: {
          ativo: boolean | null
          atualizado_em: string | null
          descricao: string
          etapa: string
          id: string
          template: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean | null
          atualizado_em?: string | null
          descricao: string
          etapa: string
          id?: string
          template: string
        }
        Update: {
          ativo?: boolean | null
          atualizado_em?: string | null
          descricao?: string
          etapa?: string
          id?: string
          template?: string
        }
        Relationships: []
      }
      clara_config: {
        Row: {
          ativo: boolean
          created_at: string
          folder_id: string
          id: number
          mensagem_agendar: string
          mensagem_documentos: string
          mensagem_recebido: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          folder_id: string
          id?: number
          mensagem_agendar: string
          mensagem_documentos: string
          mensagem_recebido?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          folder_id?: string
          id?: number
          mensagem_agendar?: string
          mensagem_documentos?: string
          mensagem_recebido?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "clara_config_folder_id_fkey"
            columns: ["folder_id"]
            isOneToOne: false
            referencedRelation: "meta_inbox_folders"
            referencedColumns: ["id"]
          },
        ]
      }
      clara_conversa_estado: {
        Row: {
          aguardando_humano: boolean
          contato_id: string
          contexto: NonNullable<Json>
          created_at: string
          etapa: string
          id: string
          optout: boolean
          telefone: string
          ultima_resposta_em: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          aguardando_humano?: boolean
          contato_id: string
          contexto?: NonNullable<Json>
          created_at?: string
          etapa?: string
          id?: string
          optout?: boolean
          telefone?: string
          ultima_resposta_em?: string | null
          updated_at?: string
        }
        Update: {
          aguardando_humano?: boolean
          contato_id?: string
          contexto?: NonNullable<Json>
          created_at?: string
          etapa?: string
          id?: string
          optout?: boolean
          telefone?: string
          ultima_resposta_em?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "clara_conversa_estado_contato_id_fkey"
            columns: ["contato_id"]
            isOneToOne: true
            referencedRelation: "meta_whatsapp_contatos"
            referencedColumns: ["id"]
          },
        ]
      }
      cliente_usa_config: {
        Row: {
          atualizado_em: string
          criado_em: string
          ia_ativa: boolean
          idioma: string
          idioma_interface: string
          limite_respostas: number
          prompt_ia: string
          respostas_usadas: number
          teste_ate: string | null
          usa_b2b: boolean
          user_id: string
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          criado_em?: string
          ia_ativa?: boolean
          idioma?: string
          idioma_interface?: string
          limite_respostas?: number
          prompt_ia?: string
          respostas_usadas?: number
          teste_ate?: string | null
          usa_b2b?: boolean
          user_id: string
        }
        Update: {
          atualizado_em?: string
          criado_em?: string
          ia_ativa?: boolean
          idioma?: string
          idioma_interface?: string
          limite_respostas?: number
          prompt_ia?: string
          respostas_usadas?: number
          teste_ate?: string | null
          usa_b2b?: boolean
          user_id?: string
        }
        Relationships: []
      }
      cloudflare_config: {
        Row: {
          account_id: string | null
          api_token: string | null
          atualizado_em: string
          criado_em: string
          id: string
          subdominio: string | null
          validado_em: string | null
        }
        ComputedFields: never
        Insert: {
          account_id?: string | null
          api_token?: string | null
          atualizado_em?: string
          criado_em?: string
          id?: string
          subdominio?: string | null
          validado_em?: string | null
        }
        Update: {
          account_id?: string | null
          api_token?: string | null
          atualizado_em?: string
          criado_em?: string
          id?: string
          subdominio?: string | null
          validado_em?: string | null
        }
        Relationships: []
      }
      cobmais_conhecimento: {
        Row: {
          acao: string
          criado_em: string
          descricao_tela: string | null
          id: string
          nome_fluxo: string
          passo_numero: number
          screenshot_description: string | null
          seletor: string | null
          sessao_id: string
          url_pagina: string | null
          valor: string | null
        }
        ComputedFields: never
        Insert: {
          acao: string
          criado_em?: string
          descricao_tela?: string | null
          id?: string
          nome_fluxo: string
          passo_numero: number
          screenshot_description?: string | null
          seletor?: string | null
          sessao_id: string
          url_pagina?: string | null
          valor?: string | null
        }
        Update: {
          acao?: string
          criado_em?: string
          descricao_tela?: string | null
          id?: string
          nome_fluxo?: string
          passo_numero?: number
          screenshot_description?: string | null
          seletor?: string | null
          sessao_id?: string
          url_pagina?: string | null
          valor?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cobmais_conhecimento_sessao_id_fkey"
            columns: ["sessao_id"]
            isOneToOne: false
            referencedRelation: "cobmais_sessoes_gravadas"
            referencedColumns: ["id"]
          },
        ]
      }
      cobmais_importacao_stage: {
        Row: {
          contrato: string
          cpf: string
          credor: string
          nome: string
          numero_parcela: string
          observacao: string | null
          run_id: string
          source_key: string
          status: string | null
          valor: number
          vencimento: string | null
        }
        ComputedFields: never
        Insert: {
          contrato: string
          cpf: string
          credor: string
          nome: string
          numero_parcela: string
          observacao?: string | null
          run_id: string
          source_key: string
          status?: string | null
          valor?: number
          vencimento?: string | null
        }
        Update: {
          contrato?: string
          cpf?: string
          credor?: string
          nome?: string
          numero_parcela?: string
          observacao?: string | null
          run_id?: string
          source_key?: string
          status?: string | null
          valor?: number
          vencimento?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cobmais_importacao_stage_run_id_fkey"
            columns: ["run_id"]
            isOneToOne: false
            referencedRelation: "cobmais_importacoes_diarias"
            referencedColumns: ["id"]
          },
        ]
      }
      cobmais_importacoes_diarias: {
        Row: {
          atualizados: number
          ausentes_baixados: number
          concluido_em: string | null
          conflitos: number
          erro_mensagem: string | null
          fase: string
          id: string
          importado_por: string
          iniciado_em: string
          inseridos: number
          linhas_repetidas: number
          nome_arquivo: string
          pagos: number
          processador_lease_ate: string | null
          processador_token: string | null
          progresso: number
          registros_processados: number
          status: string
          storage_path: string | null
          tamanho_bytes: number
          tentativas: number
          total_linhas: number
          total_parcelas: number
          ultima_atividade_em: string
        }
        ComputedFields: never
        Insert: {
          atualizados?: number
          ausentes_baixados?: number
          concluido_em?: string | null
          conflitos?: number
          erro_mensagem?: string | null
          fase?: string
          id?: string
          importado_por?: string
          iniciado_em?: string
          inseridos?: number
          linhas_repetidas?: number
          nome_arquivo: string
          pagos?: number
          processador_lease_ate?: string | null
          processador_token?: string | null
          progresso?: number
          registros_processados?: number
          status?: string
          storage_path?: string | null
          tamanho_bytes?: number
          tentativas?: number
          total_linhas?: number
          total_parcelas?: number
          ultima_atividade_em?: string
        }
        Update: {
          atualizados?: number
          ausentes_baixados?: number
          concluido_em?: string | null
          conflitos?: number
          erro_mensagem?: string | null
          fase?: string
          id?: string
          importado_por?: string
          iniciado_em?: string
          inseridos?: number
          linhas_repetidas?: number
          nome_arquivo?: string
          pagos?: number
          processador_lease_ate?: string | null
          processador_token?: string | null
          progresso?: number
          registros_processados?: number
          status?: string
          storage_path?: string | null
          tamanho_bytes?: number
          tentativas?: number
          total_linhas?: number
          total_parcelas?: number
          ultima_atividade_em?: string
        }
        Relationships: []
      }
      cobmais_sessoes_gravadas: {
        Row: {
          criado_em: string
          criado_por: string
          descricao: string | null
          finalizado_em: string | null
          id: string
          nome: string
          status: string
          total_passos: number
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          criado_por: string
          descricao?: string | null
          finalizado_em?: string | null
          id?: string
          nome: string
          status?: string
          total_passos?: number
        }
        Update: {
          criado_em?: string
          criado_por?: string
          descricao?: string | null
          finalizado_em?: string | null
          id?: string
          nome?: string
          status?: string
          total_passos?: number
        }
        Relationships: []
      }
      cobranca_b2b_leads: {
        Row: {
          cidade: string | null
          created_at: string
          enviado_em: string | null
          id: string
          job_id: string | null
          nicho: string | null
          nome: string | null
          place_id: string | null
          telefone: string
        }
        ComputedFields: never
        Insert: {
          cidade?: string | null
          created_at?: string
          enviado_em?: string | null
          id?: string
          job_id?: string | null
          nicho?: string | null
          nome?: string | null
          place_id?: string | null
          telefone: string
        }
        Update: {
          cidade?: string | null
          created_at?: string
          enviado_em?: string | null
          id?: string
          job_id?: string | null
          nicho?: string | null
          nome?: string | null
          place_id?: string | null
          telefone?: string
        }
        Relationships: []
      }
      comite_carteira_nm_item: {
        Row: {
          atraso_dias: number
          cpf_cnpj: string
          credor_tipo: string
          faixa: string
          id: string
          risco: number
          snapshot_id: string
        }
        ComputedFields: never
        Insert: {
          atraso_dias?: number
          cpf_cnpj: string
          credor_tipo: string
          faixa: string
          id?: string
          risco?: number
          snapshot_id: string
        }
        Update: {
          atraso_dias?: number
          cpf_cnpj?: string
          credor_tipo?: string
          faixa?: string
          id?: string
          risco?: number
          snapshot_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "comite_carteira_nm_item_snapshot_id_fkey"
            columns: ["snapshot_id"]
            isOneToOne: false
            referencedRelation: "comite_carteira_nm_snapshot"
            referencedColumns: ["id"]
          },
        ]
      }
      comite_carteira_nm_snapshot: {
        Row: {
          arquivo_nome: string | null
          ativo: boolean
          id: string
          importado_em: string
          importado_por: string | null
          total_cpfs_unicos: number
          total_linhas: number
          total_risco: number
        }
        ComputedFields: never
        Insert: {
          arquivo_nome?: string | null
          ativo?: boolean
          id?: string
          importado_em?: string
          importado_por?: string | null
          total_cpfs_unicos?: number
          total_linhas?: number
          total_risco?: number
        }
        Update: {
          arquivo_nome?: string | null
          ativo?: boolean
          id?: string
          importado_em?: string
          importado_por?: string | null
          total_cpfs_unicos?: number
          total_linhas?: number
          total_risco?: number
        }
        Relationships: []
      }
      comite_metas_novomundo: {
        Row: {
          atualizado_em: string
          atualizado_por: string | null
          criado_em: string
          faixa: string
          id: string
          mes_ano: string
          meta_valor: number
          tipo: string
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          atualizado_por?: string | null
          criado_em?: string
          faixa: string
          id?: string
          mes_ano: string
          meta_valor?: number
          tipo: string
        }
        Update: {
          atualizado_em?: string
          atualizado_por?: string | null
          criado_em?: string
          faixa?: string
          id?: string
          mes_ano?: string
          meta_valor?: number
          tipo?: string
        }
        Relationships: []
      }
      comite_textos_novomundo: {
        Row: {
          atualizado_em: string
          atualizado_por: string | null
          bloco: string
          conteudo: string
          criado_em: string
          id: string
          mes_ano: string
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          atualizado_por?: string | null
          bloco: string
          conteudo?: string
          criado_em?: string
          id?: string
          mes_ano: string
        }
        Update: {
          atualizado_em?: string
          atualizado_por?: string | null
          bloco?: string
          conteudo?: string
          criado_em?: string
          id?: string
          mes_ano?: string
        }
        Relationships: []
      }
      configuracoes_motivacao: {
        Row: {
          atualizado_em: string
          atualizado_por: string | null
          criado_em: string
          frase_autor: string | null
          frase_custom: string | null
          frase_data: string | null
          id: string
          mural_top3_visivel: boolean
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          atualizado_por?: string | null
          criado_em?: string
          frase_autor?: string | null
          frase_custom?: string | null
          frase_data?: string | null
          id?: string
          mural_top3_visivel?: boolean
        }
        Update: {
          atualizado_em?: string
          atualizado_por?: string | null
          criado_em?: string
          frase_autor?: string | null
          frase_custom?: string | null
          frase_data?: string | null
          id?: string
          mural_top3_visivel?: boolean
        }
        Relationships: []
      }
      consulta_cpf_notificacoes: {
        Row: {
          assigned_user_id: string
          cpf: string
          cpf_copiado_em: string | null
          created_at: string
          credor: string | null
          id: string
          lida_em: string | null
          nome: string | null
          telefones: string | null
          telefones_suffix: string[]
          total_debitos: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assigned_user_id: string
          cpf: string
          cpf_copiado_em?: string | null
          created_at?: string
          credor?: string | null
          id?: string
          lida_em?: string | null
          nome?: string | null
          telefones?: string | null
          telefones_suffix?: string[]
          total_debitos?: number
          updated_at?: string
        }
        Update: {
          assigned_user_id?: string
          cpf?: string
          cpf_copiado_em?: string | null
          created_at?: string
          credor?: string | null
          id?: string
          lida_em?: string | null
          nome?: string | null
          telefones?: string | null
          telefones_suffix?: string[]
          total_debitos?: number
          updated_at?: string
        }
        Relationships: []
      }
      consultoria_alunos: {
        Row: {
          ativo: boolean
          atualizado_em: string
          criado_em: string
          email: string
          empresa: string | null
          id: string
          is_admin_consultoria: boolean
          nome: string
          telefone: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          atualizado_em?: string
          criado_em?: string
          email: string
          empresa?: string | null
          id?: string
          is_admin_consultoria?: boolean
          nome: string
          telefone?: string | null
          user_id: string
        }
        Update: {
          ativo?: boolean
          atualizado_em?: string
          criado_em?: string
          email?: string
          empresa?: string | null
          id?: string
          is_admin_consultoria?: boolean
          nome?: string
          telefone?: string | null
          user_id?: string
        }
        Relationships: []
      }
      consultoria_aulas: {
        Row: {
          atualizado_em: string
          conteudo_md: string
          criado_em: string
          id: string
          modulo_id: number
          numero: number
          ordem: number
          titulo: string
          video_url: string | null
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          conteudo_md?: string
          criado_em?: string
          id?: string
          modulo_id: number
          numero: number
          ordem: number
          titulo: string
          video_url?: string | null
        }
        Update: {
          atualizado_em?: string
          conteudo_md?: string
          criado_em?: string
          id?: string
          modulo_id?: number
          numero?: number
          ordem?: number
          titulo?: string
          video_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "consultoria_aulas_modulo_id_fkey"
            columns: ["modulo_id"]
            isOneToOne: false
            referencedRelation: "consultoria_modulos"
            referencedColumns: ["id"]
          },
        ]
      }
      consultoria_duvidas: {
        Row: {
          aluno_id: string
          atualizado_em: string
          aula_id: string | null
          criado_em: string
          id: string
          modulo_id: number | null
          pergunta: string
          respondido_em: string | null
          respondido_por: string | null
          resposta: string | null
          status: Database["public"]["Enums"]["consultoria_duvida_status"]
        }
        ComputedFields: never
        Insert: {
          aluno_id: string
          atualizado_em?: string
          aula_id?: string | null
          criado_em?: string
          id?: string
          modulo_id?: number | null
          pergunta: string
          respondido_em?: string | null
          respondido_por?: string | null
          resposta?: string | null
          status?: Database["public"]["Enums"]["consultoria_duvida_status"]
        }
        Update: {
          aluno_id?: string
          atualizado_em?: string
          aula_id?: string | null
          criado_em?: string
          id?: string
          modulo_id?: number | null
          pergunta?: string
          respondido_em?: string | null
          respondido_por?: string | null
          resposta?: string | null
          status?: Database["public"]["Enums"]["consultoria_duvida_status"]
        }
        Relationships: [
          {
            foreignKeyName: "consultoria_duvidas_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "consultoria_alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consultoria_duvidas_aula_id_fkey"
            columns: ["aula_id"]
            isOneToOne: false
            referencedRelation: "consultoria_aulas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consultoria_duvidas_modulo_id_fkey"
            columns: ["modulo_id"]
            isOneToOne: false
            referencedRelation: "consultoria_modulos"
            referencedColumns: ["id"]
          },
        ]
      }
      consultoria_materiais: {
        Row: {
          atualizado_em: string
          aula_id: string | null
          criado_em: string
          descricao: string | null
          id: string
          modulo_id: number | null
          nome: string
          ordem: number
          storage_path: string | null
          tipo: Database["public"]["Enums"]["consultoria_material_tipo"]
          url_externa: string | null
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          aula_id?: string | null
          criado_em?: string
          descricao?: string | null
          id?: string
          modulo_id?: number | null
          nome: string
          ordem?: number
          storage_path?: string | null
          tipo: Database["public"]["Enums"]["consultoria_material_tipo"]
          url_externa?: string | null
        }
        Update: {
          atualizado_em?: string
          aula_id?: string | null
          criado_em?: string
          descricao?: string | null
          id?: string
          modulo_id?: number | null
          nome?: string
          ordem?: number
          storage_path?: string | null
          tipo?: Database["public"]["Enums"]["consultoria_material_tipo"]
          url_externa?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "consultoria_materiais_aula_id_fkey"
            columns: ["aula_id"]
            isOneToOne: false
            referencedRelation: "consultoria_aulas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consultoria_materiais_modulo_id_fkey"
            columns: ["modulo_id"]
            isOneToOne: false
            referencedRelation: "consultoria_modulos"
            referencedColumns: ["id"]
          },
        ]
      }
      consultoria_modulos: {
        Row: {
          atualizado_em: string
          criado_em: string
          descricao: string | null
          duracao: string | null
          id: number
          ordem: number
          titulo: string
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          criado_em?: string
          descricao?: string | null
          duracao?: string | null
          id: number
          ordem: number
          titulo: string
        }
        Update: {
          atualizado_em?: string
          criado_em?: string
          descricao?: string | null
          duracao?: string | null
          id?: number
          ordem?: number
          titulo?: string
        }
        Relationships: []
      }
      consultoria_progresso: {
        Row: {
          aluno_id: string
          atualizado_em: string
          aula_id: string
          criado_em: string
          data_conclusao: string | null
          data_inicio: string | null
          id: string
          progresso: number
          status: Database["public"]["Enums"]["consultoria_status"]
        }
        ComputedFields: never
        Insert: {
          aluno_id: string
          atualizado_em?: string
          aula_id: string
          criado_em?: string
          data_conclusao?: string | null
          data_inicio?: string | null
          id?: string
          progresso?: number
          status?: Database["public"]["Enums"]["consultoria_status"]
        }
        Update: {
          aluno_id?: string
          atualizado_em?: string
          aula_id?: string
          criado_em?: string
          data_conclusao?: string | null
          data_inicio?: string | null
          id?: string
          progresso?: number
          status?: Database["public"]["Enums"]["consultoria_status"]
        }
        Relationships: [
          {
            foreignKeyName: "consultoria_progresso_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "consultoria_alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consultoria_progresso_aula_id_fkey"
            columns: ["aula_id"]
            isOneToOne: false
            referencedRelation: "consultoria_aulas"
            referencedColumns: ["id"]
          },
        ]
      }
      cotacoes_minimas: {
        Row: {
          data_registro: string
          moeda: string
          updated_at: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          data_registro: string
          moeda: string
          updated_at?: string
          valor: number
        }
        Update: {
          data_registro?: string
          moeda?: string
          updated_at?: string
          valor?: number
        }
        Relationships: []
      }
      cotacoes_moedas: {
        Row: {
          created_at: string
          data: string
          eur: number
          id: string
          usd: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data: string
          eur: number
          id?: string
          usd: number
        }
        Update: {
          created_at?: string
          data?: string
          eur?: number
          id?: string
          usd?: number
        }
        Relationships: []
      }
      credor_desconto_faixas: {
        Row: {
          created_at: string
          credor: string
          desc_avista: number
          desc_parcelado: number
          dias_ate: number | null
          dias_de: number
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          credor: string
          desc_avista?: number
          desc_parcelado?: number
          dias_ate?: number | null
          dias_de?: number
          id?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          credor?: string
          desc_avista?: number
          desc_parcelado?: number
          dias_ate?: number | null
          dias_de?: number
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      credor_relatorio_config: {
        Row: {
          ativo: boolean
          credor_slug: string
          criado_em: string
          frequencia: string
          id: string
          telefone: string
          ultimo_envio_mensal: string | null
          ultimo_envio_semanal: string | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          credor_slug: string
          criado_em?: string
          frequencia?: string
          id?: string
          telefone: string
          ultimo_envio_mensal?: string | null
          ultimo_envio_semanal?: string | null
        }
        Update: {
          ativo?: boolean
          credor_slug?: string
          criado_em?: string
          frequencia?: string
          id?: string
          telefone?: string
          ultimo_envio_mensal?: string | null
          ultimo_envio_semanal?: string | null
        }
        Relationships: []
      }
      credor_tokens: {
        Row: {
          ativo: boolean
          credor_slug: string
          criado_em: string
          id: string
          token: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          credor_slug: string
          criado_em?: string
          id?: string
          token: string
        }
        Update: {
          ativo?: boolean
          credor_slug?: string
          criado_em?: string
          id?: string
          token?: string
        }
        Relationships: []
      }
      devedor_eventos: {
        Row: {
          arquivo_nome: string | null
          arquivo_url: string | null
          criado_em: string
          criado_por: string
          descricao: string
          devedor_id: string
          id: string
          tipo: string
        }
        ComputedFields: never
        Insert: {
          arquivo_nome?: string | null
          arquivo_url?: string | null
          criado_em?: string
          criado_por: string
          descricao?: string
          devedor_id: string
          id?: string
          tipo: string
        }
        Update: {
          arquivo_nome?: string | null
          arquivo_url?: string | null
          criado_em?: string
          criado_por?: string
          descricao?: string
          devedor_id?: string
          id?: string
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "devedor_eventos_devedor_id_fkey"
            columns: ["devedor_id"]
            isOneToOne: false
            referencedRelation: "devedores"
            referencedColumns: ["id"]
          },
        ]
      }
      devedor_telefones: {
        Row: {
          ativo: boolean | null
          autorizado: boolean | null
          criado_em: string | null
          criado_por: string
          devedor_cpf: string
          id: string
          is_contato: boolean | null
          is_whatsapp: boolean | null
          numero: string
          observacao: string | null
          ramal: string | null
          tipo: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean | null
          autorizado?: boolean | null
          criado_em?: string | null
          criado_por: string
          devedor_cpf: string
          id?: string
          is_contato?: boolean | null
          is_whatsapp?: boolean | null
          numero: string
          observacao?: string | null
          ramal?: string | null
          tipo?: string
        }
        Update: {
          ativo?: boolean | null
          autorizado?: boolean | null
          criado_em?: string | null
          criado_por?: string
          devedor_cpf?: string
          id?: string
          is_contato?: boolean | null
          is_whatsapp?: boolean | null
          numero?: string
          observacao?: string | null
          ramal?: string | null
          tipo?: string
        }
        Relationships: []
      }
      devedores: {
        Row: {
          arquivo_importacao: string | null
          ativo: boolean
          atualizado_em: string
          cobmais_acordo_detectado: boolean
          cobmais_atualizado_em: string | null
          cobmais_chave: string | null
          cobmais_status: string | null
          contrato: string | null
          cpf: string
          credor: string | null
          criado_em: string
          data_vencimento: string | null
          descricao: string | null
          estagio: string
          id: string
          importacao_id: string | null
          importado_por: string | null
          nome: string
          telefone: string | null
          valor_atualizado: number
          valor_original: number
          whatsapp_opt_in: boolean
          whatsapp_opt_in_em: string | null
          whatsapp_opt_in_origem: string | null
        }
        ComputedFields: never
        Insert: {
          arquivo_importacao?: string | null
          ativo?: boolean
          atualizado_em?: string
          cobmais_acordo_detectado?: boolean
          cobmais_atualizado_em?: string | null
          cobmais_chave?: string | null
          cobmais_status?: string | null
          contrato?: string | null
          cpf: string
          credor?: string | null
          criado_em?: string
          data_vencimento?: string | null
          descricao?: string | null
          estagio?: string
          id?: string
          importacao_id?: string | null
          importado_por?: string | null
          nome: string
          telefone?: string | null
          valor_atualizado?: number
          valor_original?: number
          whatsapp_opt_in?: boolean
          whatsapp_opt_in_em?: string | null
          whatsapp_opt_in_origem?: string | null
        }
        Update: {
          arquivo_importacao?: string | null
          ativo?: boolean
          atualizado_em?: string
          cobmais_acordo_detectado?: boolean
          cobmais_atualizado_em?: string | null
          cobmais_chave?: string | null
          cobmais_status?: string | null
          contrato?: string | null
          cpf?: string
          credor?: string | null
          criado_em?: string
          data_vencimento?: string | null
          descricao?: string | null
          estagio?: string
          id?: string
          importacao_id?: string | null
          importado_por?: string | null
          nome?: string
          telefone?: string | null
          valor_atualizado?: number
          valor_original?: number
          whatsapp_opt_in?: boolean
          whatsapp_opt_in_em?: string | null
          whatsapp_opt_in_origem?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "devedores_importacao_id_fkey"
            columns: ["importacao_id"]
            isOneToOne: false
            referencedRelation: "importacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      discador_3c_chamada_atual: {
        Row: {
          agente_id: number
          campanha_id: number
          chamada_id: string
          conectado_em: string
          cpf: string
          recebido_em: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          agente_id: number
          campanha_id: number
          chamada_id: string
          conectado_em: string
          cpf: string
          recebido_em?: string
          user_id: string
        }
        Update: {
          agente_id?: number
          campanha_id?: number
          chamada_id?: string
          conectado_em?: string
          cpf?: string
          recebido_em?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "discador_3c_chamada_atual_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      discador_3c_config: {
        Row: {
          ativo: boolean
          atualizado_em: string
          campanha_id: number
          campanha_nome: string
          lista_id: number | null
          owner_id: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          atualizado_em?: string
          campanha_id: number
          campanha_nome: string
          lista_id?: number | null
          owner_id: string
        }
        Update: {
          ativo?: boolean
          atualizado_em?: string
          campanha_id?: number
          campanha_nome?: string
          lista_id?: number | null
          owner_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "discador_3c_config_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      discador_3c_destinos: {
        Row: {
          cpf: string
          importacao_id: string
          telefone_sufixo: string
        }
        ComputedFields: never
        Insert: {
          cpf: string
          importacao_id: string
          telefone_sufixo: string
        }
        Update: {
          cpf?: string
          importacao_id?: string
          telefone_sufixo?: string
        }
        Relationships: [
          {
            foreignKeyName: "discador_3c_destinos_importacao_id_fkey"
            columns: ["importacao_id"]
            isOneToOne: false
            referencedRelation: "discador_3c_importacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      discador_3c_importacoes: {
        Row: {
          atualizado_em: string
          campanha_id: number
          cursor_cpf: string
          estado: string
          examinados: number
          filtrados: number
          id: string
          importados: number
          lista_id: number
          owner_id: string
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          campanha_id: number
          cursor_cpf?: string
          estado?: string
          examinados?: number
          filtrados?: number
          id?: string
          importados?: number
          lista_id: number
          owner_id: string
        }
        Update: {
          atualizado_em?: string
          campanha_id?: number
          cursor_cpf?: string
          estado?: string
          examinados?: number
          filtrados?: number
          id?: string
          importados?: number
          lista_id?: number
          owner_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "discador_3c_importacoes_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      envio_meta_compartilhamentos: {
        Row: {
          criado_em: string
          job_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          job_id: string
          user_id: string
        }
        Update: {
          criado_em?: string
          job_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "envio_meta_compartilhamentos_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "envio_meta_job"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "envio_meta_compartilhamentos_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      envio_meta_job: {
        Row: {
          atual_instancia: string | null
          atual_telefone: string | null
          bloqueados_blacklist: NonNullable<Json>
          concluido_em: string | null
          created_at: string
          credor: string | null
          custo_brl: number | null
          custo_categoria: string | null
          custo_cobrados: number | null
          custo_fx_rate: number | null
          custo_gratis: number | null
          custo_preco_usd: number | null
          custo_total_contatos: number | null
          custo_usd: number | null
          dias_antirrepeticao: number
          enviados: number
          erros: number
          falhas_por_instancia_run: NonNullable<Json>
          folder_id: string | null
          id: string
          ignorados_repetidos: NonNullable<Json>
          iniciado_em: string
          instancia_ids: string[]
          instancias_bloqueadas: NonNullable<Json>
          instancias_bloqueadas_run: NonNullable<Json>
          instancias_risco_aceito: string[]
          max_seg: number
          min_seg: number
          modo_rajada: boolean
          msgs_por_segundo: number
          nome_campanha: string | null
          permitir_qualidade_baixa: boolean
          permitir_reenvio_recente: boolean
          proximo_em: string | null
          reabilitacao_checada_em: string | null
          saude_checada_em: string | null
          sem_whatsapp: number
          status: string
          status_motivo: string | null
          template_id: string | null
          template_id_by_instance: NonNullable<Json>
          template_nome: string | null
          template_variantes: NonNullable<Json>
          tenant_id: string
          total: number
          ultima_instancia_id: string | null
          updated_at: string
          user_id: string
          validar_no_envio: boolean
          worker_lock_token: string | null
          worker_locked_until: string | null
        }
        ComputedFields: never
        Insert: {
          atual_instancia?: string | null
          atual_telefone?: string | null
          bloqueados_blacklist?: NonNullable<Json>
          concluido_em?: string | null
          created_at?: string
          credor?: string | null
          custo_brl?: number | null
          custo_categoria?: string | null
          custo_cobrados?: number | null
          custo_fx_rate?: number | null
          custo_gratis?: number | null
          custo_preco_usd?: number | null
          custo_total_contatos?: number | null
          custo_usd?: number | null
          dias_antirrepeticao?: number
          enviados?: number
          erros?: number
          falhas_por_instancia_run?: NonNullable<Json>
          folder_id?: string | null
          id?: string
          ignorados_repetidos?: NonNullable<Json>
          iniciado_em?: string
          instancia_ids?: string[]
          instancias_bloqueadas?: NonNullable<Json>
          instancias_bloqueadas_run?: NonNullable<Json>
          instancias_risco_aceito?: string[]
          max_seg?: number
          min_seg?: number
          modo_rajada?: boolean
          msgs_por_segundo?: number
          nome_campanha?: string | null
          permitir_qualidade_baixa?: boolean
          permitir_reenvio_recente?: boolean
          proximo_em?: string | null
          reabilitacao_checada_em?: string | null
          saude_checada_em?: string | null
          sem_whatsapp?: number
          status?: string
          status_motivo?: string | null
          template_id?: string | null
          template_id_by_instance?: NonNullable<Json>
          template_nome?: string | null
          template_variantes?: NonNullable<Json>
          tenant_id?: string
          total?: number
          ultima_instancia_id?: string | null
          updated_at?: string
          user_id: string
          validar_no_envio?: boolean
          worker_lock_token?: string | null
          worker_locked_until?: string | null
        }
        Update: {
          atual_instancia?: string | null
          atual_telefone?: string | null
          bloqueados_blacklist?: NonNullable<Json>
          concluido_em?: string | null
          created_at?: string
          credor?: string | null
          custo_brl?: number | null
          custo_categoria?: string | null
          custo_cobrados?: number | null
          custo_fx_rate?: number | null
          custo_gratis?: number | null
          custo_preco_usd?: number | null
          custo_total_contatos?: number | null
          custo_usd?: number | null
          dias_antirrepeticao?: number
          enviados?: number
          erros?: number
          falhas_por_instancia_run?: NonNullable<Json>
          folder_id?: string | null
          id?: string
          ignorados_repetidos?: NonNullable<Json>
          iniciado_em?: string
          instancia_ids?: string[]
          instancias_bloqueadas?: NonNullable<Json>
          instancias_bloqueadas_run?: NonNullable<Json>
          instancias_risco_aceito?: string[]
          max_seg?: number
          min_seg?: number
          modo_rajada?: boolean
          msgs_por_segundo?: number
          nome_campanha?: string | null
          permitir_qualidade_baixa?: boolean
          permitir_reenvio_recente?: boolean
          proximo_em?: string | null
          reabilitacao_checada_em?: string | null
          saude_checada_em?: string | null
          sem_whatsapp?: number
          status?: string
          status_motivo?: string | null
          template_id?: string | null
          template_id_by_instance?: NonNullable<Json>
          template_nome?: string | null
          template_variantes?: NonNullable<Json>
          tenant_id?: string
          total?: number
          ultima_instancia_id?: string | null
          updated_at?: string
          user_id?: string
          validar_no_envio?: boolean
          worker_lock_token?: string | null
          worker_locked_until?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "envio_meta_job_folder_id_fkey"
            columns: ["folder_id"]
            isOneToOne: false
            referencedRelation: "meta_inbox_folders"
            referencedColumns: ["id"]
          },
        ]
      }
      envio_meta_job_item: {
        Row: {
          atraso: string | null
          cpf: string | null
          created_at: string
          credor: string | null
          erro: string | null
          id: string
          instancia_id: string | null
          instancia_nome: string | null
          job_id: string
          nome: string | null
          ordem: number
          processado_em: string | null
          saldo: number | null
          status: string
          telefone: string
          template_id_resolvido: string | null
          template_nome_enviado: string | null
          tenant_id: string
          tentativas: number
          updated_at: string
          variante_idx: number
          vars: NonNullable<Json>
          wa_message_id: string | null
          wa_validado: string | null
        }
        ComputedFields: never
        Insert: {
          atraso?: string | null
          cpf?: string | null
          created_at?: string
          credor?: string | null
          erro?: string | null
          id?: string
          instancia_id?: string | null
          instancia_nome?: string | null
          job_id: string
          nome?: string | null
          ordem: number
          processado_em?: string | null
          saldo?: number | null
          status?: string
          telefone: string
          template_id_resolvido?: string | null
          template_nome_enviado?: string | null
          tenant_id?: string
          tentativas?: number
          updated_at?: string
          variante_idx?: number
          vars?: NonNullable<Json>
          wa_message_id?: string | null
          wa_validado?: string | null
        }
        Update: {
          atraso?: string | null
          cpf?: string | null
          created_at?: string
          credor?: string | null
          erro?: string | null
          id?: string
          instancia_id?: string | null
          instancia_nome?: string | null
          job_id?: string
          nome?: string | null
          ordem?: number
          processado_em?: string | null
          saldo?: number | null
          status?: string
          telefone?: string
          template_id_resolvido?: string | null
          template_nome_enviado?: string | null
          tenant_id?: string
          tentativas?: number
          updated_at?: string
          variante_idx?: number
          vars?: NonNullable<Json>
          wa_message_id?: string | null
          wa_validado?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "envio_meta_job_item_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "envio_meta_job"
            referencedColumns: ["id"]
          },
        ]
      }
      envio_meta_job_resultado: {
        Row: {
          acordos_fechados: number
          acordos_valor: number
          calculado_em: string
          contatos_responderam: number
          conversas_abertas: number
          created_at: string
          enviados: number
          falhas: number
          job_id: string
          respostas: number
          taxa_acordo: number
          taxa_resposta: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          acordos_fechados?: number
          acordos_valor?: number
          calculado_em?: string
          contatos_responderam?: number
          conversas_abertas?: number
          created_at?: string
          enviados?: number
          falhas?: number
          job_id: string
          respostas?: number
          taxa_acordo?: number
          taxa_resposta?: number
          updated_at?: string
        }
        Update: {
          acordos_fechados?: number
          acordos_valor?: number
          calculado_em?: string
          contatos_responderam?: number
          conversas_abertas?: number
          created_at?: string
          enviados?: number
          falhas?: number
          job_id?: string
          respostas?: number
          taxa_acordo?: number
          taxa_resposta?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "envio_meta_job_resultado_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: true
            referencedRelation: "envio_meta_job"
            referencedColumns: ["id"]
          },
        ]
      }
      estrategia_cliente: {
        Row: {
          acordo_quebrado: boolean
          atraso_dias: number | null
          contrato: string | null
          cpf: string
          credor: string | null
          criado_em: string
          faixa_valor_parcela: string | null
          id: string
          idade: number | null
          importacao_id: string
          localizado: boolean
          nome: string | null
          parcelas_abertas_qtd: number | null
          proxima_parcela_num: number | null
          proxima_parcela_valor: number | null
          proxima_parcela_vencimento: string | null
          reservado_ate: string | null
          reservado_por: string | null
          risco_total: number | null
          score: number
          telefone: string | null
          tipo_credor: string | null
          valor_maximo_parcela: number | null
          valor_minimo_parcela: number | null
        }
        ComputedFields: never
        Insert: {
          acordo_quebrado?: boolean
          atraso_dias?: number | null
          contrato?: string | null
          cpf: string
          credor?: string | null
          criado_em?: string
          faixa_valor_parcela?: string | null
          id?: string
          idade?: number | null
          importacao_id: string
          localizado?: boolean
          nome?: string | null
          parcelas_abertas_qtd?: number | null
          proxima_parcela_num?: number | null
          proxima_parcela_valor?: number | null
          proxima_parcela_vencimento?: string | null
          reservado_ate?: string | null
          reservado_por?: string | null
          risco_total?: number | null
          score?: number
          telefone?: string | null
          tipo_credor?: string | null
          valor_maximo_parcela?: number | null
          valor_minimo_parcela?: number | null
        }
        Update: {
          acordo_quebrado?: boolean
          atraso_dias?: number | null
          contrato?: string | null
          cpf?: string
          credor?: string | null
          criado_em?: string
          faixa_valor_parcela?: string | null
          id?: string
          idade?: number | null
          importacao_id?: string
          localizado?: boolean
          nome?: string | null
          parcelas_abertas_qtd?: number | null
          proxima_parcela_num?: number | null
          proxima_parcela_valor?: number | null
          proxima_parcela_vencimento?: string | null
          reservado_ate?: string | null
          reservado_por?: string | null
          risco_total?: number | null
          score?: number
          telefone?: string | null
          tipo_credor?: string | null
          valor_maximo_parcela?: number | null
          valor_minimo_parcela?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "estrategia_cliente_importacao_id_fkey"
            columns: ["importacao_id"]
            isOneToOne: false
            referencedRelation: "estrategia_importacao"
            referencedColumns: ["id"]
          },
        ]
      }
      estrategia_importacao: {
        Row: {
          ativo: boolean
          criado_em: string
          erro: string | null
          id: string
          importado_por: string | null
          nome_arquivo: string
          status: string | null
          storage_path: string | null
          total_acordos_quebrados: number
          total_cpfs: number
          total_localizados: number
          total_nao_localizados: number
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          criado_em?: string
          erro?: string | null
          id?: string
          importado_por?: string | null
          nome_arquivo: string
          status?: string | null
          storage_path?: string | null
          total_acordos_quebrados?: number
          total_cpfs?: number
          total_localizados?: number
          total_nao_localizados?: number
        }
        Update: {
          ativo?: boolean
          criado_em?: string
          erro?: string | null
          id?: string
          importado_por?: string | null
          nome_arquivo?: string
          status?: string | null
          storage_path?: string | null
          total_acordos_quebrados?: number
          total_cpfs?: number
          total_localizados?: number
          total_nao_localizados?: number
        }
        Relationships: []
      }
      estrategia_reserva_log: {
        Row: {
          cpfs: string[]
          criado_em: string
          filtro: Json | null
          id: string
          qtd: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cpfs?: string[]
          criado_em?: string
          filtro?: Json | null
          id?: string
          qtd: number
          user_id: string
        }
        Update: {
          cpfs?: string[]
          criado_em?: string
          filtro?: Json | null
          id?: string
          qtd?: number
          user_id?: string
        }
        Relationships: []
      }
      gastos_empresa: {
        Row: {
          categoria: string
          criado_em: string
          data_referencia: string
          descricao: string | null
          id: string
          recorrente: boolean
          user_id: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          categoria: string
          criado_em?: string
          data_referencia: string
          descricao?: string | null
          id?: string
          recorrente?: boolean
          user_id: string
          valor?: number
        }
        Update: {
          categoria?: string
          criado_em?: string
          data_referencia?: string
          descricao?: string | null
          id?: string
          recorrente?: boolean
          user_id?: string
          valor?: number
        }
        Relationships: []
      }
      gastos_funcionarios: {
        Row: {
          categoria: string
          criado_em: string
          data_referencia: string
          descricao: string | null
          funcionario_id: string
          id: string
          recorrente: boolean
          user_id: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          categoria: string
          criado_em?: string
          data_referencia: string
          descricao?: string | null
          funcionario_id: string
          id?: string
          recorrente?: boolean
          user_id: string
          valor?: number
        }
        Update: {
          categoria?: string
          criado_em?: string
          data_referencia?: string
          descricao?: string | null
          funcionario_id?: string
          id?: string
          recorrente?: boolean
          user_id?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "gastos_funcionarios_funcionario_id_fkey"
            columns: ["funcionario_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      google_maps_abastecimento_state: {
        Row: {
          id: boolean
          lock_expires_at: string | null
          lock_token: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          id?: boolean
          lock_expires_at?: string | null
          lock_token?: string | null
          updated_at?: string
        }
        Update: {
          id?: boolean
          lock_expires_at?: string | null
          lock_token?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      google_maps_api_keys: {
        Row: {
          api_key: string | null
          ativa: boolean
          created_at: string
          created_by: string | null
          email_conta: string | null
          id: string
          indisponivel_mes: string | null
          legacy_slot: string | null
          limite_bloqueio: number
          limite_maximo: number
          ordem_prioridade: number
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          api_key?: string | null
          ativa?: boolean
          created_at?: string
          created_by?: string | null
          email_conta?: string | null
          id?: string
          indisponivel_mes?: string | null
          legacy_slot?: string | null
          limite_bloqueio?: number
          limite_maximo?: number
          ordem_prioridade?: number
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          api_key?: string | null
          ativa?: boolean
          created_at?: string
          created_by?: string | null
          email_conta?: string | null
          id?: string
          indisponivel_mes?: string | null
          legacy_slot?: string | null
          limite_bloqueio?: number
          limite_maximo?: number
          ordem_prioridade?: number
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      google_maps_auto_resposta_candidatos: {
        Row: {
          atualizado_em: string
          avaliacao: number | null
          captado_em: string
          cidade: string | null
          confirmado_em: string | null
          em_teste_em: string | null
          exportado_em: string | null
          id: string
          lead_id: string
          motivo_pontuacao: string | null
          nicho: string | null
          nome: string | null
          pontuacao: number
          site: string | null
          status: string
          telefone: string
          telefone_normalizado: string
          total_avaliacoes: number | null
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          avaliacao?: number | null
          captado_em?: string
          cidade?: string | null
          confirmado_em?: string | null
          em_teste_em?: string | null
          exportado_em?: string | null
          id?: string
          lead_id: string
          motivo_pontuacao?: string | null
          nicho?: string | null
          nome?: string | null
          pontuacao?: number
          site?: string | null
          status?: string
          telefone: string
          telefone_normalizado: string
          total_avaliacoes?: number | null
        }
        Update: {
          atualizado_em?: string
          avaliacao?: number | null
          captado_em?: string
          cidade?: string | null
          confirmado_em?: string | null
          em_teste_em?: string | null
          exportado_em?: string | null
          id?: string
          lead_id?: string
          motivo_pontuacao?: string | null
          nicho?: string | null
          nome?: string | null
          pontuacao?: number
          site?: string | null
          status?: string
          telefone?: string
          telefone_normalizado?: string
          total_avaliacoes?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "google_maps_auto_resposta_candidatos_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: true
            referencedRelation: "google_maps_leads"
            referencedColumns: ["id"]
          },
        ]
      }
      google_maps_auto_resposta_config: {
        Row: {
          ativo: boolean
          atualizado_em: string
          id: boolean
          lock_expires_at: string | null
          lock_token: string | null
          max_custo_usd_dia: number
          max_requisicoes_dia: number
          meta_whatsapps_dia: number
          regiao: string
          ultima_execucao_em: string | null
          ultimo_erro: string | null
          ultimo_status: string | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          atualizado_em?: string
          id?: boolean
          lock_expires_at?: string | null
          lock_token?: string | null
          max_custo_usd_dia?: number
          max_requisicoes_dia?: number
          meta_whatsapps_dia?: number
          regiao?: string
          ultima_execucao_em?: string | null
          ultimo_erro?: string | null
          ultimo_status?: string | null
        }
        Update: {
          ativo?: boolean
          atualizado_em?: string
          id?: boolean
          lock_expires_at?: string | null
          lock_token?: string | null
          max_custo_usd_dia?: number
          max_requisicoes_dia?: number
          meta_whatsapps_dia?: number
          regiao?: string
          ultima_execucao_em?: string | null
          ultimo_erro?: string | null
          ultimo_status?: string | null
        }
        Relationships: []
      }
      google_maps_buscas: {
        Row: {
          categoria: string
          created_at: string
          custo_estimado_usd: number | null
          erro: string | null
          id: string
          localizacao: string
          origem: string
          provedor_utilizado: string | null
          raio_metros: number | null
          requisicoes_places: number
          status: string
          total_resultados: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          categoria: string
          created_at?: string
          custo_estimado_usd?: number | null
          erro?: string | null
          id?: string
          localizacao: string
          origem?: string
          provedor_utilizado?: string | null
          raio_metros?: number | null
          requisicoes_places?: number
          status?: string
          total_resultados?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          categoria?: string
          created_at?: string
          custo_estimado_usd?: number | null
          erro?: string | null
          id?: string
          localizacao?: string
          origem?: string
          provedor_utilizado?: string | null
          raio_metros?: number | null
          requisicoes_places?: number
          status?: string
          total_resultados?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      google_maps_config: {
        Row: {
          api_key: string | null
          api_key_reserva: string | null
          id: number
          reserva_ativa_mes: string | null
          reserva_updated_at: string | null
          reserva_updated_by: string | null
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          api_key?: string | null
          api_key_reserva?: string | null
          id?: number
          reserva_ativa_mes?: string | null
          reserva_updated_at?: string | null
          reserva_updated_by?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          api_key?: string | null
          api_key_reserva?: string | null
          id?: number
          reserva_ativa_mes?: string | null
          reserva_updated_at?: string | null
          reserva_updated_by?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      google_maps_lead_atribuicoes: {
        Row: {
          atribuido_em: string
          atualizado_em: string
          colaborador_id: string
          contatado_em: string | null
          dia: string
          id: string
          lead_id: string
          resultado: string | null
          retorno_em: string | null
        }
        ComputedFields: never
        Insert: {
          atribuido_em?: string
          atualizado_em?: string
          colaborador_id: string
          contatado_em?: string | null
          dia?: string
          id?: string
          lead_id: string
          resultado?: string | null
          retorno_em?: string | null
        }
        Update: {
          atribuido_em?: string
          atualizado_em?: string
          colaborador_id?: string
          contatado_em?: string | null
          dia?: string
          id?: string
          lead_id?: string
          resultado?: string | null
          retorno_em?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "google_maps_lead_atribuicoes_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: true
            referencedRelation: "google_maps_leads"
            referencedColumns: ["id"]
          },
        ]
      }
      google_maps_leads: {
        Row: {
          avaliacao: number | null
          busca_id: string
          categoria: string | null
          created_at: string
          endereco: string | null
          enviado_whatsapp: boolean
          id: string
          instagram_atualizado_em: string | null
          instagram_seguidores: number | null
          instagram_site: string | null
          instagram_status: string | null
          instagram_url: string | null
          instagram_username: string | null
          latitude: number | null
          longitude: number | null
          nome: string
          place_id: string | null
          resultado_aquecimento: string | null
          site: string | null
          telefone: string | null
          telefone_internacional: string | null
          tem_whatsapp: boolean | null
          total_avaliacoes: number | null
          usado_aquecimento_em: string | null
          user_id: string
          whatsapp_verificado_em: string | null
        }
        ComputedFields: never
        Insert: {
          avaliacao?: number | null
          busca_id: string
          categoria?: string | null
          created_at?: string
          endereco?: string | null
          enviado_whatsapp?: boolean
          id?: string
          instagram_atualizado_em?: string | null
          instagram_seguidores?: number | null
          instagram_site?: string | null
          instagram_status?: string | null
          instagram_url?: string | null
          instagram_username?: string | null
          latitude?: number | null
          longitude?: number | null
          nome: string
          place_id?: string | null
          resultado_aquecimento?: string | null
          site?: string | null
          telefone?: string | null
          telefone_internacional?: string | null
          tem_whatsapp?: boolean | null
          total_avaliacoes?: number | null
          usado_aquecimento_em?: string | null
          user_id: string
          whatsapp_verificado_em?: string | null
        }
        Update: {
          avaliacao?: number | null
          busca_id?: string
          categoria?: string | null
          created_at?: string
          endereco?: string | null
          enviado_whatsapp?: boolean
          id?: string
          instagram_atualizado_em?: string | null
          instagram_seguidores?: number | null
          instagram_site?: string | null
          instagram_status?: string | null
          instagram_url?: string | null
          instagram_username?: string | null
          latitude?: number | null
          longitude?: number | null
          nome?: string
          place_id?: string | null
          resultado_aquecimento?: string | null
          site?: string | null
          telefone?: string | null
          telefone_internacional?: string | null
          tem_whatsapp?: boolean | null
          total_avaliacoes?: number | null
          usado_aquecimento_em?: string | null
          user_id?: string
          whatsapp_verificado_em?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "google_maps_leads_busca_id_fkey"
            columns: ["busca_id"]
            isOneToOne: false
            referencedRelation: "google_maps_buscas"
            referencedColumns: ["id"]
          },
        ]
      }
      google_maps_nicho_analises: {
        Row: {
          busca_id: string
          categoria: string
          created_at: string
          estilo: string | null
          id: string
          lead_alvo_id: string | null
          localizacao: string
          prompt: string | null
          resumo: Json | null
          sites_falharam: number
          sites_lidos: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          busca_id: string
          categoria: string
          created_at?: string
          estilo?: string | null
          id?: string
          lead_alvo_id?: string | null
          localizacao: string
          prompt?: string | null
          resumo?: Json | null
          sites_falharam?: number
          sites_lidos?: number
          user_id: string
        }
        Update: {
          busca_id?: string
          categoria?: string
          created_at?: string
          estilo?: string | null
          id?: string
          lead_alvo_id?: string | null
          localizacao?: string
          prompt?: string | null
          resumo?: Json | null
          sites_falharam?: number
          sites_lidos?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "google_maps_nicho_analises_busca_id_fkey"
            columns: ["busca_id"]
            isOneToOne: false
            referencedRelation: "google_maps_buscas"
            referencedColumns: ["id"]
          },
        ]
      }
      google_maps_scripts_usuario: {
        Row: {
          atualizado_em: string
          criado_em: string
          objecoes: NonNullable<Json>
          script_texto: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          criado_em?: string
          objecoes?: NonNullable<Json>
          script_texto: string
          user_id: string
        }
        Update: {
          atualizado_em?: string
          criado_em?: string
          objecoes?: NonNullable<Json>
          script_texto?: string
          user_id?: string
        }
        Relationships: []
      }
      google_maps_uso_chave: {
        Row: {
          chave_id: string
          created_at: string
          mes_referencia: string
          total_consultas: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          chave_id: string
          created_at?: string
          mes_referencia: string
          total_consultas?: number
          updated_at?: string
        }
        Update: {
          chave_id?: string
          created_at?: string
          mes_referencia?: string
          total_consultas?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "google_maps_uso_chave_chave_id_fkey"
            columns: ["chave_id"]
            isOneToOne: false
            referencedRelation: "google_maps_api_keys"
            referencedColumns: ["id"]
          },
        ]
      }
      google_maps_uso_mensal: {
        Row: {
          alerta_percentual: number
          created_at: string
          id: number
          limite_bloqueio: number
          limite_maximo: number
          mes_referencia: string
          total_consultas: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          alerta_percentual?: number
          created_at?: string
          id?: number
          limite_bloqueio?: number
          limite_maximo?: number
          mes_referencia: string
          total_consultas?: number
          updated_at?: string
        }
        Update: {
          alerta_percentual?: number
          created_at?: string
          id?: number
          limite_bloqueio?: number
          limite_maximo?: number
          mes_referencia?: string
          total_consultas?: number
          updated_at?: string
        }
        Relationships: []
      }
      google_maps_uso_provedor: {
        Row: {
          created_at: string
          limite_bloqueio: number
          limite_maximo: number
          mes_referencia: string
          provedor: string
          total_consultas: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          limite_bloqueio?: number
          limite_maximo?: number
          mes_referencia: string
          provedor: string
          total_consultas?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          limite_bloqueio?: number
          limite_maximo?: number
          mes_referencia?: string
          provedor?: string
          total_consultas?: number
          updated_at?: string
        }
        Relationships: []
      }
      grupo_empresarial_membros: {
        Row: {
          cpf_cnpj: string
          criado_em: string
          criado_por: string
          grupo_id: string
          id: string
          nome_grupo: string
        }
        ComputedFields: never
        Insert: {
          cpf_cnpj: string
          criado_em?: string
          criado_por: string
          grupo_id?: string
          id?: string
          nome_grupo: string
        }
        Update: {
          cpf_cnpj?: string
          criado_em?: string
          criado_por?: string
          grupo_id?: string
          id?: string
          nome_grupo?: string
        }
        Relationships: []
      }
      higienizacao_contatos_inbox: {
        Row: {
          contato_id: string | null
          cpf: string
          credor: string
          criado_em: string
          evidencia: string
          id: string
          identificado_em: string
          instancia_id: string | null
          mensagem_id: string | null
          motivo: string
          origem: string
          status: string
          telefone: string
          telefone_sufixo: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          contato_id?: string | null
          cpf: string
          credor: string
          criado_em?: string
          evidencia?: string
          id?: string
          identificado_em?: string
          instancia_id?: string | null
          mensagem_id?: string | null
          motivo: string
          origem: string
          status: string
          telefone: string
          telefone_sufixo: string
          user_id: string
        }
        Update: {
          contato_id?: string | null
          cpf?: string
          credor?: string
          criado_em?: string
          evidencia?: string
          id?: string
          identificado_em?: string
          instancia_id?: string | null
          mensagem_id?: string | null
          motivo?: string
          origem?: string
          status?: string
          telefone?: string
          telefone_sufixo?: string
          user_id?: string
        }
        Relationships: []
      }
      iago_avisos_espera: {
        Row: {
          contato_id: string
          mensagem_id: string | null
          reservado_em: string
          status: string
        }
        ComputedFields: never
        Insert: {
          contato_id: string
          mensagem_id?: string | null
          reservado_em?: string
          status?: string
        }
        Update: {
          contato_id?: string
          mensagem_id?: string | null
          reservado_em?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "iago_avisos_espera_contato_id_fkey"
            columns: ["contato_id"]
            isOneToOne: true
            referencedRelation: "meta_whatsapp_contatos"
            referencedColumns: ["id"]
          },
        ]
      }
      iago_boleto_envio_diario: {
        Row: {
          cpf: string
          criado_em: string
          dia: string
        }
        ComputedFields: never
        Insert: {
          cpf: string
          criado_em?: string
          dia: string
        }
        Update: {
          cpf?: string
          criado_em?: string
          dia?: string
        }
        Relationships: []
      }
      iago_config: {
        Row: {
          aprendizado_auto: boolean
          assina_nome: boolean
          ativo: boolean
          aviso_espera_ativo: boolean
          created_at: string
          delay_digitacao_seg: number
          desconto_avista_pct: number | null
          desconto_parcelado_pct: number | null
          followup_ativo: boolean
          followup_hora_fim: number
          followup_hora_inicio: number
          followup_horas: number
          followup_texto: string
          followup2_ativo: boolean
          followup2_horas: number
          followup3_ativo: boolean
          followup3_horas: number
          id: string
          instrucoes_gerais: string
          limite_msgs_dia: number
          persona_nome: string
          tom: string
          ume_consulta_ativa: boolean
          ume_tabela: string
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          aprendizado_auto?: boolean
          assina_nome?: boolean
          ativo?: boolean
          aviso_espera_ativo?: boolean
          created_at?: string
          delay_digitacao_seg?: number
          desconto_avista_pct?: number | null
          desconto_parcelado_pct?: number | null
          followup_ativo?: boolean
          followup_hora_fim?: number
          followup_hora_inicio?: number
          followup_horas?: number
          followup_texto?: string
          followup2_ativo?: boolean
          followup2_horas?: number
          followup3_ativo?: boolean
          followup3_horas?: number
          id?: string
          instrucoes_gerais?: string
          limite_msgs_dia?: number
          persona_nome?: string
          tom?: string
          ume_consulta_ativa?: boolean
          ume_tabela?: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          aprendizado_auto?: boolean
          assina_nome?: boolean
          ativo?: boolean
          aviso_espera_ativo?: boolean
          created_at?: string
          delay_digitacao_seg?: number
          desconto_avista_pct?: number | null
          desconto_parcelado_pct?: number | null
          followup_ativo?: boolean
          followup_hora_fim?: number
          followup_hora_inicio?: number
          followup_horas?: number
          followup_texto?: string
          followup2_ativo?: boolean
          followup2_horas?: number
          followup3_ativo?: boolean
          followup3_horas?: number
          id?: string
          instrucoes_gerais?: string
          limite_msgs_dia?: number
          persona_nome?: string
          tom?: string
          ume_consulta_ativa?: boolean
          ume_tabela?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      iago_conhecimento: {
        Row: {
          ativo: boolean
          conteudo: string
          created_at: string
          gatilho: string | null
          id: string
          origem: string
          tipo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          conteudo: string
          created_at?: string
          gatilho?: string | null
          id?: string
          origem?: string
          tipo?: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          conteudo?: string
          created_at?: string
          gatilho?: string | null
          id?: string
          origem?: string
          tipo?: string
          updated_at?: string
        }
        Relationships: []
      }
      iago_conversa_estado: {
        Row: {
          aguardando_humano: boolean
          contato_id: string
          contexto: NonNullable<Json>
          cpf: string | null
          created_at: string
          etapa: string
          followup_em: string | null
          followup_etapa: number
          followup_feito: boolean
          id: string
          msgs_dia: string | null
          msgs_hoje: number
          optout: boolean
          telefone: string
          ultima_msg_cliente_em: string | null
          ultima_msg_em: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          aguardando_humano?: boolean
          contato_id: string
          contexto?: NonNullable<Json>
          cpf?: string | null
          created_at?: string
          etapa?: string
          followup_em?: string | null
          followup_etapa?: number
          followup_feito?: boolean
          id?: string
          msgs_dia?: string | null
          msgs_hoje?: number
          optout?: boolean
          telefone?: string
          ultima_msg_cliente_em?: string | null
          ultima_msg_em?: string | null
          updated_at?: string
        }
        Update: {
          aguardando_humano?: boolean
          contato_id?: string
          contexto?: NonNullable<Json>
          cpf?: string | null
          created_at?: string
          etapa?: string
          followup_em?: string | null
          followup_etapa?: number
          followup_feito?: boolean
          id?: string
          msgs_dia?: string | null
          msgs_hoje?: number
          optout?: boolean
          telefone?: string
          ultima_msg_cliente_em?: string | null
          ultima_msg_em?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      iago_falhas: {
        Row: {
          contato_id: string | null
          criado_em: string
          detalhe: string | null
          entrada_id: string | null
          id: string
          motivo: string
        }
        ComputedFields: never
        Insert: {
          contato_id?: string | null
          criado_em?: string
          detalhe?: string | null
          entrada_id?: string | null
          id?: string
          motivo: string
        }
        Update: {
          contato_id?: string | null
          criado_em?: string
          detalhe?: string | null
          entrada_id?: string | null
          id?: string
          motivo?: string
        }
        Relationships: []
      }
      iago_plantao_transferencia: {
        Row: {
          assumido_em: string
          contato_id: string
          created_at: string
          devolvido_em: string | null
          etiqueta_original_id: string
          folder_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assumido_em?: string
          contato_id: string
          created_at?: string
          devolvido_em?: string | null
          etiqueta_original_id: string
          folder_id?: string | null
          updated_at?: string
        }
        Update: {
          assumido_em?: string
          contato_id?: string
          created_at?: string
          devolvido_em?: string | null
          etiqueta_original_id?: string
          folder_id?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      icred_oportunidades: {
        Row: {
          celular: string | null
          cpf: string
          created_at: string
          created_by: string | null
          id: string
          lote: string | null
          nome: string | null
          observacao: string | null
          produto: string
          status: string
          updated_at: string
          valor_liberado: number | null
        }
        ComputedFields: never
        Insert: {
          celular?: string | null
          cpf: string
          created_at?: string
          created_by?: string | null
          id?: string
          lote?: string | null
          nome?: string | null
          observacao?: string | null
          produto?: string
          status?: string
          updated_at?: string
          valor_liberado?: number | null
        }
        Update: {
          celular?: string | null
          cpf?: string
          created_at?: string
          created_by?: string | null
          id?: string
          lote?: string | null
          nome?: string | null
          observacao?: string | null
          produto?: string
          status?: string
          updated_at?: string
          valor_liberado?: number | null
        }
        Relationships: []
      }
      importacao_jobs: {
        Row: {
          atualizado_em: string
          credor: string
          criado_em: string
          dados_json: Json | null
          erro_mensagem: string | null
          id: string
          layout: string
          nome_arquivo: string
          registros_inseridos: number
          status: string
          total_registros: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          credor?: string
          criado_em?: string
          dados_json?: Json | null
          erro_mensagem?: string | null
          id?: string
          layout?: string
          nome_arquivo: string
          registros_inseridos?: number
          status?: string
          total_registros?: number
          user_id: string
        }
        Update: {
          atualizado_em?: string
          credor?: string
          criado_em?: string
          dados_json?: Json | null
          erro_mensagem?: string | null
          id?: string
          layout?: string
          nome_arquivo?: string
          registros_inseridos?: number
          status?: string
          total_registros?: number
          user_id?: string
        }
        Relationships: []
      }
      importacoes: {
        Row: {
          credor: string
          criado_em: string
          id: string
          importado_por: string
          nome_arquivo: string
          total_registros: number
        }
        ComputedFields: never
        Insert: {
          credor: string
          criado_em?: string
          id?: string
          importado_por: string
          nome_arquivo: string
          total_registros?: number
        }
        Update: {
          credor?: string
          criado_em?: string
          id?: string
          importado_por?: string
          nome_arquivo?: string
          total_registros?: number
        }
        Relationships: []
      }
      instagram_perfil_cache: {
        Row: {
          atualizado_em: string
          biografia: string | null
          created_at: string
          erro: string | null
          nome_completo: string | null
          seguidores: number | null
          site: string | null
          username: string
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          biografia?: string | null
          created_at?: string
          erro?: string | null
          nome_completo?: string | null
          seguidores?: number | null
          site?: string | null
          username: string
        }
        Update: {
          atualizado_em?: string
          biografia?: string | null
          created_at?: string
          erro?: string | null
          nome_completo?: string | null
          seguidores?: number | null
          site?: string | null
          username?: string
        }
        Relationships: []
      }
      lembrete_envio_progresso: {
        Row: {
          cliente_nome: string | null
          cliente_telefone: string | null
          criado_em: string
          data_envio: string
          enviado_em: string | null
          erro_mensagem: string | null
          id: string
          pagamento_id: string
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cliente_nome?: string | null
          cliente_telefone?: string | null
          criado_em?: string
          data_envio?: string
          enviado_em?: string | null
          erro_mensagem?: string | null
          id?: string
          pagamento_id: string
          status?: string
          user_id: string
        }
        Update: {
          cliente_nome?: string | null
          cliente_telefone?: string | null
          criado_em?: string
          data_envio?: string
          enviado_em?: string | null
          erro_mensagem?: string | null
          id?: string
          pagamento_id?: string
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      lembrete_mensagens_templates: {
        Row: {
          ativo: boolean | null
          audio_url: string | null
          botoes_choices: Json | null
          botoes_texto: string | null
          created_at: string | null
          id: string
          mensagem: string
          ordem: number | null
          tipo_lembrete: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean | null
          audio_url?: string | null
          botoes_choices?: Json | null
          botoes_texto?: string | null
          created_at?: string | null
          id?: string
          mensagem: string
          ordem?: number | null
          tipo_lembrete: string
          user_id: string
        }
        Update: {
          ativo?: boolean | null
          audio_url?: string | null
          botoes_choices?: Json | null
          botoes_texto?: string | null
          created_at?: string | null
          id?: string
          mensagem?: string
          ordem?: number | null
          tipo_lembrete?: string
          user_id?: string
        }
        Relationships: []
      }
      lembretes_lidos: {
        Row: {
          criado_em: string
          id: string
          pagamento_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          id?: string
          pagamento_id: string
          user_id: string
        }
        Update: {
          criado_em?: string
          id?: string
          pagamento_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lembretes_lidos_pagamento_id_fkey"
            columns: ["pagamento_id"]
            isOneToOne: false
            referencedRelation: "pagamentos"
            referencedColumns: ["id"]
          },
        ]
      }
      limpa_nome_leads: {
        Row: {
          created_at: string
          enviado_em: string | null
          id: string
          job_id: string | null
          telefone: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          enviado_em?: string | null
          id?: string
          job_id?: string | null
          telefone: string
        }
        Update: {
          created_at?: string
          enviado_em?: string | null
          id?: string
          job_id?: string | null
          telefone?: string
        }
        Relationships: []
      }
      loterias_config: {
        Row: {
          alertas: boolean
          ativo: boolean
          id: number
          lock_ate: string | null
          lock_id: string | null
          ultima_execucao: string | null
        }
        ComputedFields: never
        Insert: {
          alertas?: boolean
          ativo?: boolean
          id?: number
          lock_ate?: string | null
          lock_id?: string | null
          ultima_execucao?: string | null
        }
        Update: {
          alertas?: boolean
          ativo?: boolean
          id?: number
          lock_ate?: string | null
          lock_id?: string | null
          ultima_execucao?: string | null
        }
        Relationships: []
      }
      loterias_palpites: {
        Row: {
          acertos: number | null
          amostra: number
          aviso_em: string | null
          base_ate: number
          concurso: number
          conferido_em: string | null
          criado_em: string
          custo: number | null
          data_alvo: string
          dezenas: NonNullable<Json>
          estrategia: string
          extras: NonNullable<Json>
          faixas: NonNullable<Json>
          id: string
          modalidade: string
          premio: number | null
          solicitacao_id: string
          versao: string
        }
        ComputedFields: never
        Insert: {
          acertos?: number | null
          amostra?: number
          aviso_em?: string | null
          base_ate: number
          concurso: number
          conferido_em?: string | null
          criado_em?: string
          custo?: number | null
          data_alvo: string
          dezenas: NonNullable<Json>
          estrategia: string
          extras?: NonNullable<Json>
          faixas?: NonNullable<Json>
          id?: string
          modalidade: string
          premio?: number | null
          solicitacao_id?: string
          versao?: string
        }
        Update: {
          acertos?: number | null
          amostra?: number
          aviso_em?: string | null
          base_ate?: number
          concurso?: number
          conferido_em?: string | null
          criado_em?: string
          custo?: number | null
          data_alvo?: string
          dezenas?: NonNullable<Json>
          estrategia?: string
          extras?: NonNullable<Json>
          faixas?: NonNullable<Json>
          id?: string
          modalidade?: string
          premio?: number | null
          solicitacao_id?: string
          versao?: string
        }
        Relationships: []
      }
      loterias_repeticoes: {
        Row: {
          aviso_em: string | null
          concurso: number
          criado_em: string
          id: string
          modalidade: string
          palpite_id: string
        }
        ComputedFields: never
        Insert: {
          aviso_em?: string | null
          concurso: number
          criado_em?: string
          id?: string
          modalidade: string
          palpite_id: string
        }
        Update: {
          aviso_em?: string | null
          concurso?: number
          criado_em?: string
          id?: string
          modalidade?: string
          palpite_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "loterias_repeticoes_palpite_id_fkey"
            columns: ["palpite_id"]
            isOneToOne: false
            referencedRelation: "loterias_palpites"
            referencedColumns: ["id"]
          },
        ]
      }
      loterias_resultados: {
        Row: {
          capturado_em: string
          concurso: number
          data_sorteio: string
          dezenas: NonNullable<Json>
          extras: NonNullable<Json>
          fonte: string
          modalidade: string
          premios: NonNullable<Json>
          proxima_data: string | null
          proximo_concurso: number | null
          segundo_sorteio: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          capturado_em?: string
          concurso: number
          data_sorteio: string
          dezenas?: NonNullable<Json>
          extras?: NonNullable<Json>
          fonte: string
          modalidade: string
          premios?: NonNullable<Json>
          proxima_data?: string | null
          proximo_concurso?: number | null
          segundo_sorteio?: NonNullable<Json>
        }
        Update: {
          capturado_em?: string
          concurso?: number
          data_sorteio?: string
          dezenas?: NonNullable<Json>
          extras?: NonNullable<Json>
          fonte?: string
          modalidade?: string
          premios?: NonNullable<Json>
          proxima_data?: string | null
          proximo_concurso?: number | null
          segundo_sorteio?: NonNullable<Json>
        }
        Relationships: []
      }
      loterias_sync: {
        Row: {
          atualizado_em: string
          erro: string | null
          fonte: string | null
          historico_completo: boolean
          modalidade: string
          total_historico: number
          ultima_tentativa: string | null
          ultimo_sucesso: string | null
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          erro?: string | null
          fonte?: string | null
          historico_completo?: boolean
          modalidade: string
          total_historico?: number
          ultima_tentativa?: string | null
          ultimo_sucesso?: string | null
        }
        Update: {
          atualizado_em?: string
          erro?: string | null
          fonte?: string | null
          historico_completo?: boolean
          modalidade?: string
          total_historico?: number
          ultima_tentativa?: string | null
          ultimo_sucesso?: string | null
        }
        Relationships: []
      }
      marketbet_proxies_gerados: {
        Row: {
          aplicado_em: string | null
          aplicado_em_instancia: string | null
          cidade: string | null
          criado_em: string
          estado: string | null
          host: string
          id: string
          password: string
          porta: number
          proxy_string: string
          tipo: string | null
          username: string
        }
        ComputedFields: never
        Insert: {
          aplicado_em?: string | null
          aplicado_em_instancia?: string | null
          cidade?: string | null
          criado_em?: string
          estado?: string | null
          host: string
          id?: string
          password: string
          porta: number
          proxy_string: string
          tipo?: string | null
          username: string
        }
        Update: {
          aplicado_em?: string | null
          aplicado_em_instancia?: string | null
          cidade?: string | null
          criado_em?: string
          estado?: string | null
          host?: string
          id?: string
          password?: string
          porta?: number
          proxy_string?: string
          tipo?: string | null
          username?: string
        }
        Relationships: [
          {
            foreignKeyName: "marketbet_proxies_gerados_aplicado_em_instancia_fkey"
            columns: ["aplicado_em_instancia"]
            isOneToOne: false
            referencedRelation: "user_whatsapp_instances"
            referencedColumns: ["id"]
          },
        ]
      }
      marketbet_proxy_log: {
        Row: {
          acao: string
          criado_em: string
          id: string
          payload: Json | null
          resposta: Json | null
          sucesso: boolean | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          acao: string
          criado_em?: string
          id?: string
          payload?: Json | null
          resposta?: Json | null
          sucesso?: boolean | null
          user_id?: string | null
        }
        Update: {
          acao?: string
          criado_em?: string
          id?: string
          payload?: Json | null
          resposta?: Json | null
          sucesso?: boolean | null
          user_id?: string | null
        }
        Relationships: []
      }
      mentor_conversas: {
        Row: {
          content: string
          criado_em: string
          id: string
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          criado_em?: string
          id?: string
          role: string
          user_id: string
        }
        Update: {
          content?: string
          criado_em?: string
          id?: string
          role?: string
          user_id?: string
        }
        Relationships: []
      }
      meta_aquecimento_auto_respondedores: {
        Row: {
          atualizado_em: string
          cidade: string | null
          confianca: number
          id: string
          instancia_id: string | null
          lead_id: string | null
          motivo_classificacao: string
          nicho: string | null
          nome: string | null
          primeira_deteccao_em: string
          quantidade_respostas: number
          telefone: string
          telefone_normalizado: string
          ultima_deteccao_em: string
          ultima_resposta: string | null
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          cidade?: string | null
          confianca?: number
          id?: string
          instancia_id?: string | null
          lead_id?: string | null
          motivo_classificacao: string
          nicho?: string | null
          nome?: string | null
          primeira_deteccao_em?: string
          quantidade_respostas?: number
          telefone: string
          telefone_normalizado: string
          ultima_deteccao_em?: string
          ultima_resposta?: string | null
        }
        Update: {
          atualizado_em?: string
          cidade?: string | null
          confianca?: number
          id?: string
          instancia_id?: string | null
          lead_id?: string | null
          motivo_classificacao?: string
          nicho?: string | null
          nome?: string | null
          primeira_deteccao_em?: string
          quantidade_respostas?: number
          telefone?: string
          telefone_normalizado?: string
          ultima_deteccao_em?: string
          ultima_resposta?: string | null
        }
        Relationships: []
      }
      meta_aquecimento_destino_log: {
        Row: {
          auto_resposta_confirmada: boolean
          cidade: string | null
          custo_estimado: number
          destino_instancia_id: string | null
          destino_telefone: string
          dia: string
          entregue_em: string | null
          enviado_em: string
          erro: string | null
          fonte: string
          id: string
          instancia_id: string | null
          lead_id: string | null
          lido_em: string | null
          nicho: string | null
          respondeu_em: string | null
          resposta_classificacao: string | null
          resposta_texto: string | null
          segundos_para_resposta: number | null
          status: string
          template: string | null
          wamid: string | null
        }
        ComputedFields: never
        Insert: {
          auto_resposta_confirmada?: boolean
          cidade?: string | null
          custo_estimado?: number
          destino_instancia_id?: string | null
          destino_telefone: string
          dia: string
          entregue_em?: string | null
          enviado_em?: string
          erro?: string | null
          fonte: string
          id?: string
          instancia_id?: string | null
          lead_id?: string | null
          lido_em?: string | null
          nicho?: string | null
          respondeu_em?: string | null
          resposta_classificacao?: string | null
          resposta_texto?: string | null
          segundos_para_resposta?: number | null
          status?: string
          template?: string | null
          wamid?: string | null
        }
        Update: {
          auto_resposta_confirmada?: boolean
          cidade?: string | null
          custo_estimado?: number
          destino_instancia_id?: string | null
          destino_telefone?: string
          dia?: string
          entregue_em?: string | null
          enviado_em?: string
          erro?: string | null
          fonte?: string
          id?: string
          instancia_id?: string | null
          lead_id?: string | null
          lido_em?: string | null
          nicho?: string | null
          respondeu_em?: string | null
          resposta_classificacao?: string | null
          resposta_texto?: string | null
          segundos_para_resposta?: number | null
          status?: string
          template?: string | null
          wamid?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "meta_aquecimento_destino_log_instancia_id_fkey"
            columns: ["instancia_id"]
            isOneToOne: false
            referencedRelation: "meta_whatsapp_instances"
            referencedColumns: ["id"]
          },
        ]
      }
      meta_aquecimento_orcamento: {
        Row: {
          atualizado_em: string
          custo_marketing: number
          custo_utility: number
          dia: string
          gasto_reais: number
          teto_reais: number
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          custo_marketing?: number
          custo_utility?: number
          dia: string
          gasto_reais?: number
          teto_reais?: number
        }
        Update: {
          atualizado_em?: string
          custo_marketing?: number
          custo_utility?: number
          dia?: string
          gasto_reais?: number
          teto_reais?: number
        }
        Relationships: []
      }
      meta_aquecimento_pares: {
        Row: {
          criado_em: string
          emissor_id: string
          id: string
          receptor_id: string
          tenant_id: string
          trocas_hoje: number
          trocas_total: number
          ultima_troca_em: string | null
          ultimo_reset: string | null
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          emissor_id: string
          id?: string
          receptor_id: string
          tenant_id?: string
          trocas_hoje?: number
          trocas_total?: number
          ultima_troca_em?: string | null
          ultimo_reset?: string | null
        }
        Update: {
          criado_em?: string
          emissor_id?: string
          id?: string
          receptor_id?: string
          tenant_id?: string
          trocas_hoje?: number
          trocas_total?: number
          ultima_troca_em?: string | null
          ultimo_reset?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "meta_aquecimento_pares_emissor_id_fkey"
            columns: ["emissor_id"]
            isOneToOne: false
            referencedRelation: "meta_whatsapp_instances"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meta_aquecimento_pares_receptor_id_fkey"
            columns: ["receptor_id"]
            isOneToOne: false
            referencedRelation: "meta_whatsapp_instances"
            referencedColumns: ["id"]
          },
        ]
      }
      meta_aquecimento_trilha: {
        Row: {
          alvo_unicos_dia: number
          atualizado_em: string
          criado_em: string
          decisao_ia: Json | null
          dia: string
          id: string
          instancia_id: string
          mix_leads_pct: number
          mix_uazapi_pct: number
          modo_intensivo: boolean
          motivo: string | null
          origem_campanha_id: string | null
          status: string
          tier_alvo: number | null
          tier_atual: number | null
          unicos_7d: number
        }
        ComputedFields: never
        Insert: {
          alvo_unicos_dia?: number
          atualizado_em?: string
          criado_em?: string
          decisao_ia?: Json | null
          dia: string
          id?: string
          instancia_id: string
          mix_leads_pct?: number
          mix_uazapi_pct?: number
          modo_intensivo?: boolean
          motivo?: string | null
          origem_campanha_id?: string | null
          status?: string
          tier_alvo?: number | null
          tier_atual?: number | null
          unicos_7d?: number
        }
        Update: {
          alvo_unicos_dia?: number
          atualizado_em?: string
          criado_em?: string
          decisao_ia?: Json | null
          dia?: string
          id?: string
          instancia_id?: string
          mix_leads_pct?: number
          mix_uazapi_pct?: number
          modo_intensivo?: boolean
          motivo?: string | null
          origem_campanha_id?: string | null
          status?: string
          tier_alvo?: number | null
          tier_atual?: number | null
          unicos_7d?: number
        }
        Relationships: [
          {
            foreignKeyName: "meta_aquecimento_trilha_instancia_id_fkey"
            columns: ["instancia_id"]
            isOneToOne: false
            referencedRelation: "meta_whatsapp_instances"
            referencedColumns: ["id"]
          },
        ]
      }
      meta_atendimento_estado: {
        Row: {
          atualizado_em: string
          id: number
          tenant_id: string
          ultimo_index: number
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          id: number
          tenant_id?: string
          ultimo_index?: number
        }
        Update: {
          atualizado_em?: string
          id?: number
          tenant_id?: string
          ultimo_index?: number
        }
        Relationships: []
      }
      meta_atendimento_fila: {
        Row: {
          ativo: boolean
          criado_em: string
          etiqueta_id: string | null
          id: string
          ordem: number
          tenant_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          criado_em?: string
          etiqueta_id?: string | null
          id?: string
          ordem: number
          tenant_id?: string
          user_id: string
        }
        Update: {
          ativo?: boolean
          criado_em?: string
          etiqueta_id?: string | null
          id?: string
          ordem?: number
          tenant_id?: string
          user_id?: string
        }
        Relationships: []
      }
      meta_atendimento_rodizio_estado: {
        Row: {
          atualizado_em: string
          folder_key: string
          tenant_id: string
          ultima_ordem: number | null
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          folder_key: string
          tenant_id: string
          ultima_ordem?: number | null
        }
        Update: {
          atualizado_em?: string
          folder_key?: string
          tenant_id?: string
          ultima_ordem?: number | null
        }
        Relationships: []
      }
      meta_atrasados_config: {
        Row: {
          ativado_em: string | null
          ativo: boolean
          atualizado_em: string
          ciclo_ate: string | null
          criado_em: string
          custo_autorizado_em: string | null
          id: string
          idioma: string
          lease_ate: string | null
          lease_token: string | null
          max_seg: number
          min_seg: number
          owner_id: string
          template_nome: string
          tenant_id: string
          variaveis_map: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          ativado_em?: string | null
          ativo?: boolean
          atualizado_em?: string
          ciclo_ate?: string | null
          criado_em?: string
          custo_autorizado_em?: string | null
          id?: string
          idioma?: string
          lease_ate?: string | null
          lease_token?: string | null
          max_seg?: number
          min_seg?: number
          owner_id?: string
          template_nome?: string
          tenant_id?: string
          variaveis_map?: NonNullable<Json>
        }
        Update: {
          ativado_em?: string | null
          ativo?: boolean
          atualizado_em?: string
          ciclo_ate?: string | null
          criado_em?: string
          custo_autorizado_em?: string | null
          id?: string
          idioma?: string
          lease_ate?: string | null
          lease_token?: string | null
          max_seg?: number
          min_seg?: number
          owner_id?: string
          template_nome?: string
          tenant_id?: string
          variaveis_map?: NonNullable<Json>
        }
        Relationships: []
      }
      meta_atrasados_envios: {
        Row: {
          acordo_id: string
          atendente_nome: string | null
          atualizado_em: string
          cliente_nome: string | null
          config_id: string
          credor: string | null
          criado_em: string
          dia_envio: string
          etapa: number
          id: string
          instancia_id: string | null
          instancia_nome: string | null
          mensagem: string | null
          motivo: string | null
          pagamento_id: string
          status: string
          telefone: string
          user_id: string
          vencimento: string
          wa_message_id: string | null
        }
        ComputedFields: never
        Insert: {
          acordo_id: string
          atendente_nome?: string | null
          atualizado_em?: string
          cliente_nome?: string | null
          config_id: string
          credor?: string | null
          criado_em?: string
          dia_envio: string
          etapa: number
          id?: string
          instancia_id?: string | null
          instancia_nome?: string | null
          mensagem?: string | null
          motivo?: string | null
          pagamento_id: string
          status?: string
          telefone: string
          user_id: string
          vencimento: string
          wa_message_id?: string | null
        }
        Update: {
          acordo_id?: string
          atendente_nome?: string | null
          atualizado_em?: string
          cliente_nome?: string | null
          config_id?: string
          credor?: string | null
          criado_em?: string
          dia_envio?: string
          etapa?: number
          id?: string
          instancia_id?: string | null
          instancia_nome?: string | null
          mensagem?: string | null
          motivo?: string | null
          pagamento_id?: string
          status?: string
          telefone?: string
          user_id?: string
          vencimento?: string
          wa_message_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "meta_atrasados_envios_config_id_fkey"
            columns: ["config_id"]
            isOneToOne: false
            referencedRelation: "meta_atrasados_config"
            referencedColumns: ["id"]
          },
        ]
      }
      meta_auto_resposta_eventos: {
        Row: {
          criado_em: string
          detectado_em: string
          id: string
          instancia_id: string
          mensagem_chave: string
          origem: string
          telefone_normalizado: string
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          detectado_em?: string
          id?: string
          instancia_id: string
          mensagem_chave: string
          origem: string
          telefone_normalizado: string
        }
        Update: {
          criado_em?: string
          detectado_em?: string
          id?: string
          instancia_id?: string
          mensagem_chave?: string
          origem?: string
          telefone_normalizado?: string
        }
        Relationships: []
      }
      meta_billing_alerts: {
        Row: {
          criado_em: string
          detalhes: NonNullable<Json>
          id: string
          notificado_em: string | null
          ocorreu_em: string
          tenant_id: string
          tipo: string
          valor_brl: number | null
          valor_usd: number | null
          waba_id: string | null
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          detalhes?: NonNullable<Json>
          id?: string
          notificado_em?: string | null
          ocorreu_em?: string
          tenant_id?: string
          tipo: string
          valor_brl?: number | null
          valor_usd?: number | null
          waba_id?: string | null
        }
        Update: {
          criado_em?: string
          detalhes?: NonNullable<Json>
          id?: string
          notificado_em?: string | null
          ocorreu_em?: string
          tenant_id?: string
          tipo?: string
          valor_brl?: number | null
          valor_usd?: number | null
          waba_id?: string | null
        }
        Relationships: []
      }
      meta_billing_guardrail: {
        Row: {
          atualizado_em: string
          atualizado_por: string | null
          bloquear_marketing: boolean
          id: number
          limite_diario_usd: number
          notificar_admin: boolean
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          atualizado_por?: string | null
          bloquear_marketing?: boolean
          id?: number
          limite_diario_usd?: number
          notificar_admin?: boolean
          tenant_id?: string
        }
        Update: {
          atualizado_em?: string
          atualizado_por?: string | null
          bloquear_marketing?: boolean
          id?: number
          limite_diario_usd?: number
          notificar_admin?: boolean
          tenant_id?: string
        }
        Relationships: []
      }
      meta_billing_meta_mensal: {
        Row: {
          alerta_100pct_enviado: boolean
          alerta_50pct_enviado: boolean
          alerta_80pct_enviado: boolean
          atualizado_em: string
          criado_em: string
          id: string
          limite_brl: number
          mes_ano: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          alerta_100pct_enviado?: boolean
          alerta_50pct_enviado?: boolean
          alerta_80pct_enviado?: boolean
          atualizado_em?: string
          criado_em?: string
          id?: string
          limite_brl?: number
          mes_ano: string
          tenant_id?: string
        }
        Update: {
          alerta_100pct_enviado?: boolean
          alerta_50pct_enviado?: boolean
          alerta_80pct_enviado?: boolean
          atualizado_em?: string
          criado_em?: string
          id?: string
          limite_brl?: number
          mes_ano?: string
          tenant_id?: string
        }
        Relationships: []
      }
      meta_billing_relatorio_config: {
        Row: {
          ativo: boolean
          atualizado_em: string
          atualizado_por: string | null
          hora_envio: string
          id: number
          incluir_projecao: boolean
          incluir_top_templates: boolean
          telefone_destino: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          atualizado_em?: string
          atualizado_por?: string | null
          hora_envio?: string
          id?: number
          incluir_projecao?: boolean
          incluir_top_templates?: boolean
          telefone_destino?: string
          tenant_id?: string
        }
        Update: {
          ativo?: boolean
          atualizado_em?: string
          atualizado_por?: string | null
          hora_envio?: string
          id?: number
          incluir_projecao?: boolean
          incluir_top_templates?: boolean
          telefone_destino?: string
          tenant_id?: string
        }
        Relationships: []
      }
      meta_billing_snapshot: {
        Row: {
          atualizado_em: string
          conversation_category: string
          conversation_type: string | null
          conversations_count: number
          cost_brl: number
          cost_usd: number
          criado_em: string
          dia: string
          fx_rate: number
          id: string
          tenant_id: string
          waba_id: string
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          conversation_category: string
          conversation_type?: string | null
          conversations_count?: number
          cost_brl?: number
          cost_usd?: number
          criado_em?: string
          dia: string
          fx_rate?: number
          id?: string
          tenant_id?: string
          waba_id: string
        }
        Update: {
          atualizado_em?: string
          conversation_category?: string
          conversation_type?: string | null
          conversations_count?: number
          cost_brl?: number
          cost_usd?: number
          criado_em?: string
          dia?: string
          fx_rate?: number
          id?: string
          tenant_id?: string
          waba_id?: string
        }
        Relationships: []
      }
      meta_bm_cota_reservas: {
        Row: {
          bm_id: string
          criado_em: string
          estado: string
          id: string
          instancia_id: string
        }
        ComputedFields: never
        Insert: {
          bm_id: string
          criado_em?: string
          estado?: string
          id: string
          instancia_id: string
        }
        Update: {
          bm_id?: string
          criado_em?: string
          estado?: string
          id?: string
          instancia_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "meta_bm_cota_reservas_bm_id_fkey"
            columns: ["bm_id"]
            isOneToOne: false
            referencedRelation: "meta_business_managers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meta_bm_cota_reservas_instancia_id_fkey"
            columns: ["instancia_id"]
            isOneToOne: false
            referencedRelation: "meta_whatsapp_instances"
            referencedColumns: ["id"]
          },
        ]
      }
      meta_bm_escalada_diaria: {
        Row: {
          atualizado_em: string
          bm_id: string
          dia: string
          entregues_unicos: number
          enviados_unicos: number
          etapa: number
          falhas: number
          id: string
          meta_unicos: number
          motivo: string | null
          qualidade: string | null
          respostas: number
          status: string
          tier_oficial: number | null
          unicos_entregues_7d: number
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          bm_id: string
          dia: string
          entregues_unicos?: number
          enviados_unicos?: number
          etapa: number
          falhas?: number
          id?: string
          meta_unicos?: number
          motivo?: string | null
          qualidade?: string | null
          respostas?: number
          status?: string
          tier_oficial?: number | null
          unicos_entregues_7d?: number
        }
        Update: {
          atualizado_em?: string
          bm_id?: string
          dia?: string
          entregues_unicos?: number
          enviados_unicos?: number
          etapa?: number
          falhas?: number
          id?: string
          meta_unicos?: number
          motivo?: string | null
          qualidade?: string | null
          respostas?: number
          status?: string
          tier_oficial?: number | null
          unicos_entregues_7d?: number
        }
        Relationships: [
          {
            foreignKeyName: "meta_bm_escalada_diaria_bm_id_fkey"
            columns: ["bm_id"]
            isOneToOne: false
            referencedRelation: "meta_business_managers"
            referencedColumns: ["id"]
          },
        ]
      }
      meta_bm_escalada_piloto: {
        Row: {
          ativo: boolean
          atualizado_em: string
          bm_id: string
          encerrado_em: string | null
          entrega_min_pct: number
          etapa: number
          falha_pausar_pct: number
          falha_reduzir_pct: number
          iniciado_em: string
          metas_diarias: number[]
          mix_leads_pct: number
          motivo: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          atualizado_em?: string
          bm_id: string
          encerrado_em?: string | null
          entrega_min_pct?: number
          etapa?: number
          falha_pausar_pct?: number
          falha_reduzir_pct?: number
          iniciado_em?: string
          metas_diarias?: number[]
          mix_leads_pct?: number
          motivo?: string | null
          status?: string
        }
        Update: {
          ativo?: boolean
          atualizado_em?: string
          bm_id?: string
          encerrado_em?: string | null
          entrega_min_pct?: number
          etapa?: number
          falha_pausar_pct?: number
          falha_reduzir_pct?: number
          iniciado_em?: string
          metas_diarias?: number[]
          mix_leads_pct?: number
          motivo?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "meta_bm_escalada_piloto_bm_id_fkey"
            columns: ["bm_id"]
            isOneToOne: true
            referencedRelation: "meta_business_managers"
            referencedColumns: ["id"]
          },
        ]
      }
      meta_bm_resumo_horas: {
        Row: {
          hora: string
          instancia_id: string
          quantidade: number
        }
        ComputedFields: never
        Insert: {
          hora: string
          instancia_id: string
          quantidade?: number
        }
        Update: {
          hora?: string
          instancia_id?: string
          quantidade?: number
        }
        Relationships: [
          {
            foreignKeyName: "meta_bm_resumo_horas_instancia_id_fkey"
            columns: ["instancia_id"]
            isOneToOne: false
            referencedRelation: "meta_whatsapp_instances"
            referencedColumns: ["id"]
          },
        ]
      }
      meta_bm_resumo_instancias: {
        Row: {
          inicializado_em: string
          instancia_id: string
        }
        ComputedFields: never
        Insert: {
          inicializado_em?: string
          instancia_id: string
        }
        Update: {
          inicializado_em?: string
          instancia_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "meta_bm_resumo_instancias_instancia_id_fkey"
            columns: ["instancia_id"]
            isOneToOne: true
            referencedRelation: "meta_whatsapp_instances"
            referencedColumns: ["id"]
          },
        ]
      }
      meta_business_managers: {
        Row: {
          app_id: string
          arquivada_em: string | null
          ativo: boolean
          atualizado_em: string
          business_id: string | null
          criado_em: string
          criado_por: string | null
          descricao: string | null
          id: string
          nome: string
          padrao: boolean
          partner_client_id: string | null
          tenant_id: string
          tier_diario: number
          tier_ilimitado: boolean
          tier_manual: boolean
        }
        ComputedFields: never
        Insert: {
          app_id: string
          arquivada_em?: string | null
          ativo?: boolean
          atualizado_em?: string
          business_id?: string | null
          criado_em?: string
          criado_por?: string | null
          descricao?: string | null
          id?: string
          nome: string
          padrao?: boolean
          partner_client_id?: string | null
          tenant_id?: string
          tier_diario?: number
          tier_ilimitado?: boolean
          tier_manual?: boolean
        }
        Update: {
          app_id?: string
          arquivada_em?: string | null
          ativo?: boolean
          atualizado_em?: string
          business_id?: string | null
          criado_em?: string
          criado_por?: string | null
          descricao?: string | null
          id?: string
          nome?: string
          padrao?: boolean
          partner_client_id?: string | null
          tenant_id?: string
          tier_diario?: number
          tier_ilimitado?: boolean
          tier_manual?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "meta_business_managers_partner_client_id_fkey"
            columns: ["partner_client_id"]
            isOneToOne: false
            referencedRelation: "meta_partner_clients"
            referencedColumns: ["id"]
          },
        ]
      }
      meta_call_permissions: {
        Row: {
          atualizado_em: string
          contato_id: string | null
          expira_em: string | null
          id: string
          instancia_id: string | null
          solicitado_em: string | null
          status: string
          telefone: string
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          contato_id?: string | null
          expira_em?: string | null
          id?: string
          instancia_id?: string | null
          solicitado_em?: string | null
          status?: string
          telefone: string
        }
        Update: {
          atualizado_em?: string
          contato_id?: string | null
          expira_em?: string | null
          id?: string
          instancia_id?: string | null
          solicitado_em?: string | null
          status?: string
          telefone?: string
        }
        Relationships: [
          {
            foreignKeyName: "meta_call_permissions_contato_id_fkey"
            columns: ["contato_id"]
            isOneToOne: false
            referencedRelation: "meta_whatsapp_contatos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meta_call_permissions_instancia_id_fkey"
            columns: ["instancia_id"]
            isOneToOne: false
            referencedRelation: "meta_whatsapp_instances"
            referencedColumns: ["id"]
          },
        ]
      }
      meta_campanha_agendada: {
        Row: {
          created_at: string
          data_fim_prevista: string | null
          data_inicio: string | null
          enviados: number
          erros: number
          folga_cota: number
          id: string
          instancia_ids: string[]
          max_seg: number
          min_seg: number
          nome: string
          status: string
          template_id: string
          template_id_by_instance: NonNullable<Json>
          template_nome: string
          template_variantes: NonNullable<Json>
          tenant_id: string
          total_itens: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data_fim_prevista?: string | null
          data_inicio?: string | null
          enviados?: number
          erros?: number
          folga_cota?: number
          id?: string
          instancia_ids: string[]
          max_seg?: number
          min_seg?: number
          nome: string
          status?: string
          template_id: string
          template_id_by_instance?: NonNullable<Json>
          template_nome: string
          template_variantes?: NonNullable<Json>
          tenant_id?: string
          total_itens?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          data_fim_prevista?: string | null
          data_inicio?: string | null
          enviados?: number
          erros?: number
          folga_cota?: number
          id?: string
          instancia_ids?: string[]
          max_seg?: number
          min_seg?: number
          nome?: string
          status?: string
          template_id?: string
          template_id_by_instance?: NonNullable<Json>
          template_nome?: string
          template_variantes?: NonNullable<Json>
          tenant_id?: string
          total_itens?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      meta_campanha_item: {
        Row: {
          campanha_id: string
          cliente: NonNullable<Json>
          created_at: string
          data_prevista: string
          enviado_em: string | null
          erro: string | null
          id: string
          instancia_id: string
          status: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          campanha_id: string
          cliente: NonNullable<Json>
          created_at?: string
          data_prevista: string
          enviado_em?: string | null
          erro?: string | null
          id?: string
          instancia_id: string
          status?: string
          tenant_id?: string
        }
        Update: {
          campanha_id?: string
          cliente?: NonNullable<Json>
          created_at?: string
          data_prevista?: string
          enviado_em?: string | null
          erro?: string | null
          id?: string
          instancia_id?: string
          status?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "meta_campanha_item_campanha_id_fkey"
            columns: ["campanha_id"]
            isOneToOne: false
            referencedRelation: "meta_campanha_agendada"
            referencedColumns: ["id"]
          },
        ]
      }
      meta_chamadas_bloqueadas: {
        Row: {
          bloqueado_por: string | null
          criado_em: string
          id: string
          sufixo: string
          telefone: string | null
        }
        ComputedFields: never
        Insert: {
          bloqueado_por?: string | null
          criado_em?: string
          id?: string
          sufixo: string
          telefone?: string | null
        }
        Update: {
          bloqueado_por?: string | null
          criado_em?: string
          id?: string
          sufixo?: string
          telefone?: string | null
        }
        Relationships: []
      }
      meta_contato_qualificacao: {
        Row: {
          contato_id: string
          created_at: string
          origem: string
          qualificacao_id: string
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          contato_id: string
          created_at?: string
          origem?: string
          qualificacao_id: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          contato_id?: string
          created_at?: string
          origem?: string
          qualificacao_id?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "meta_contato_qualificacao_contato_id_fkey"
            columns: ["contato_id"]
            isOneToOne: false
            referencedRelation: "meta_whatsapp_contatos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meta_contato_qualificacao_qualificacao_id_fkey"
            columns: ["qualificacao_id"]
            isOneToOne: false
            referencedRelation: "meta_qualificacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      meta_destinatario_supressao: {
        Row: {
          atualizado_em: string
          caixa_id: string | null
          caixa_nome: string | null
          categoria: string
          contato_nome: string | null
          credor: string | null
          criado_em: string
          falhas: number
          instancia_id: string | null
          motivo: string
          origem_texto: string | null
          origem_user_id: string | null
          telefone: string
          telefone_sufixo: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          caixa_id?: string | null
          caixa_nome?: string | null
          categoria?: string
          contato_nome?: string | null
          credor?: string | null
          criado_em?: string
          falhas?: number
          instancia_id?: string | null
          motivo: string
          origem_texto?: string | null
          origem_user_id?: string | null
          telefone: string
          telefone_sufixo: string
          tenant_id?: string
        }
        Update: {
          atualizado_em?: string
          caixa_id?: string | null
          caixa_nome?: string | null
          categoria?: string
          contato_nome?: string | null
          credor?: string | null
          criado_em?: string
          falhas?: number
          instancia_id?: string | null
          motivo?: string
          origem_texto?: string | null
          origem_user_id?: string | null
          telefone?: string
          telefone_sufixo?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "meta_destinatario_supressao_instancia_id_fkey"
            columns: ["instancia_id"]
            isOneToOne: false
            referencedRelation: "meta_whatsapp_instances"
            referencedColumns: ["id"]
          },
        ]
      }
      meta_envio_diario_telefone: {
        Row: {
          created_at: string
          dia: string
          instancia_id: string | null
          sufixo: string
          template_nome: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          dia: string
          instancia_id?: string | null
          sufixo: string
          template_nome?: string | null
        }
        Update: {
          created_at?: string
          dia?: string
          instancia_id?: string | null
          sufixo?: string
          template_nome?: string | null
        }
        Relationships: []
      }
      meta_envio_pool_config: {
        Row: {
          antirrepeticao_dias: number
          aquecimento_ativo: boolean
          aquecimento_max_pares_dia: number
          aquecimento_template_utility: string | null
          atualizado_em: string
          auto_pausa_red_waba: boolean
          auto_pausa_yellow: boolean
          blacklist_ativa: boolean
          bloquear_domingo: boolean
          cota_fase1: number
          cota_fase2: number
          cota_fase3: number
          cota_fase4: number
          cota_max_hora: number
          delay_max_entre_numeros_seg: number
          delay_max_mesmo_numero_seg: number
          delay_min_entre_numeros_seg: number
          delay_min_mesmo_numero_seg: number
          duracao_pausa_yellow_horas: number
          escada_retorno: NonNullable<Json>
          freio_ativo: boolean
          google_maps_captacao_ativa: boolean
          guardiao_ativo: boolean
          guardiao_janela_horas: number
          guardiao_min_saidas: number
          guardrail_block_rate_max_pct: number
          guardrail_ratio_inbound: boolean
          guardrail_ratio_min_pct: number
          horario_fim: string
          horario_inicio: string
          id: number
          liberar_qualidade_global: boolean
          nao_lidas_max_pct: number
          pct_max_cota_meta: number
          preventivo_msgs_dia: number
          quarentena_dias: number
          recuperacao_auto: boolean
          recuperacao_dias_green_alta: number
          recuperacao_intervalo_max_seg: number
          recuperacao_intervalo_min_seg: number
          recuperacao_max_por_destino_dia: number
          recuperacao_msgs_dia_piora: number
          recuperacao_msgs_max_dia: number
          recuperacao_msgs_min_dia: number
          resp_pct_atencao: number
          resp_pct_corte: number
          resp_pct_forte: number
          resposta_min_pct: number
          sem_teto_global: boolean
          supressao_ativa: boolean
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          antirrepeticao_dias?: number
          aquecimento_ativo?: boolean
          aquecimento_max_pares_dia?: number
          aquecimento_template_utility?: string | null
          atualizado_em?: string
          auto_pausa_red_waba?: boolean
          auto_pausa_yellow?: boolean
          blacklist_ativa?: boolean
          bloquear_domingo?: boolean
          cota_fase1?: number
          cota_fase2?: number
          cota_fase3?: number
          cota_fase4?: number
          cota_max_hora?: number
          delay_max_entre_numeros_seg?: number
          delay_max_mesmo_numero_seg?: number
          delay_min_entre_numeros_seg?: number
          delay_min_mesmo_numero_seg?: number
          duracao_pausa_yellow_horas?: number
          escada_retorno?: NonNullable<Json>
          freio_ativo?: boolean
          google_maps_captacao_ativa?: boolean
          guardiao_ativo?: boolean
          guardiao_janela_horas?: number
          guardiao_min_saidas?: number
          guardrail_block_rate_max_pct?: number
          guardrail_ratio_inbound?: boolean
          guardrail_ratio_min_pct?: number
          horario_fim?: string
          horario_inicio?: string
          id?: number
          liberar_qualidade_global?: boolean
          nao_lidas_max_pct?: number
          pct_max_cota_meta?: number
          preventivo_msgs_dia?: number
          quarentena_dias?: number
          recuperacao_auto?: boolean
          recuperacao_dias_green_alta?: number
          recuperacao_intervalo_max_seg?: number
          recuperacao_intervalo_min_seg?: number
          recuperacao_max_por_destino_dia?: number
          recuperacao_msgs_dia_piora?: number
          recuperacao_msgs_max_dia?: number
          recuperacao_msgs_min_dia?: number
          resp_pct_atencao?: number
          resp_pct_corte?: number
          resp_pct_forte?: number
          resposta_min_pct?: number
          sem_teto_global?: boolean
          supressao_ativa?: boolean
          tenant_id?: string
        }
        Update: {
          antirrepeticao_dias?: number
          aquecimento_ativo?: boolean
          aquecimento_max_pares_dia?: number
          aquecimento_template_utility?: string | null
          atualizado_em?: string
          auto_pausa_red_waba?: boolean
          auto_pausa_yellow?: boolean
          blacklist_ativa?: boolean
          bloquear_domingo?: boolean
          cota_fase1?: number
          cota_fase2?: number
          cota_fase3?: number
          cota_fase4?: number
          cota_max_hora?: number
          delay_max_entre_numeros_seg?: number
          delay_max_mesmo_numero_seg?: number
          delay_min_entre_numeros_seg?: number
          delay_min_mesmo_numero_seg?: number
          duracao_pausa_yellow_horas?: number
          escada_retorno?: NonNullable<Json>
          freio_ativo?: boolean
          google_maps_captacao_ativa?: boolean
          guardiao_ativo?: boolean
          guardiao_janela_horas?: number
          guardiao_min_saidas?: number
          guardrail_block_rate_max_pct?: number
          guardrail_ratio_inbound?: boolean
          guardrail_ratio_min_pct?: number
          horario_fim?: string
          horario_inicio?: string
          id?: number
          liberar_qualidade_global?: boolean
          nao_lidas_max_pct?: number
          pct_max_cota_meta?: number
          preventivo_msgs_dia?: number
          quarentena_dias?: number
          recuperacao_auto?: boolean
          recuperacao_dias_green_alta?: number
          recuperacao_intervalo_max_seg?: number
          recuperacao_intervalo_min_seg?: number
          recuperacao_max_por_destino_dia?: number
          recuperacao_msgs_dia_piora?: number
          recuperacao_msgs_max_dia?: number
          recuperacao_msgs_min_dia?: number
          resp_pct_atencao?: number
          resp_pct_corte?: number
          resp_pct_forte?: number
          resposta_min_pct?: number
          sem_teto_global?: boolean
          supressao_ativa?: boolean
          tenant_id?: string
        }
        Relationships: []
      }
      meta_envios_fila: {
        Row: {
          atraso_dias: number | null
          cooldown_ate: string | null
          cpf: string | null
          created_at: string
          enviado_em: string | null
          erro: string | null
          id: string
          instancia_id: string | null
          nome: string | null
          prioridade: number
          status: string
          telefone: string
          telefone_norm: string | null
          template_id: string | null
          tenant_id: string
          updated_at: string
          user_id: string
          valor: number | null
        }
        ComputedFields: never
        Insert: {
          atraso_dias?: number | null
          cooldown_ate?: string | null
          cpf?: string | null
          created_at?: string
          enviado_em?: string | null
          erro?: string | null
          id?: string
          instancia_id?: string | null
          nome?: string | null
          prioridade?: number
          status?: string
          telefone: string
          telefone_norm?: string | null
          template_id?: string | null
          tenant_id?: string
          updated_at?: string
          user_id: string
          valor?: number | null
        }
        Update: {
          atraso_dias?: number | null
          cooldown_ate?: string | null
          cpf?: string | null
          created_at?: string
          enviado_em?: string | null
          erro?: string | null
          id?: string
          instancia_id?: string | null
          nome?: string | null
          prioridade?: number
          status?: string
          telefone?: string
          telefone_norm?: string | null
          template_id?: string | null
          tenant_id?: string
          updated_at?: string
          user_id?: string
          valor?: number | null
        }
        Relationships: []
      }
      meta_envios_meta_diaria: {
        Row: {
          created_at: string
          data: string
          dia_numero: number
          id: string
          meta_clientes_unicos: number
          plano_dias: number
          plano_inicio: string
          plano_objetivo_unicos: number
          tenant_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data: string
          dia_numero?: number
          id?: string
          meta_clientes_unicos?: number
          plano_dias?: number
          plano_inicio?: string
          plano_objetivo_unicos?: number
          tenant_id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          data?: string
          dia_numero?: number
          id?: string
          meta_clientes_unicos?: number
          plano_dias?: number
          plano_inicio?: string
          plano_objetivo_unicos?: number
          tenant_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      meta_ia_config: {
        Row: {
          ativo: boolean
          created_at: string
          desconto_avista_pct: number
          desconto_parcelado_pct: number
          folder_id: string | null
          hora_fim: number
          hora_inicio: number
          id: string
          limite_msgs_dia: number
          max_parcelas: number
          parcela_minima: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          desconto_avista_pct?: number
          desconto_parcelado_pct?: number
          folder_id?: string | null
          hora_fim?: number
          hora_inicio?: number
          id?: string
          limite_msgs_dia?: number
          max_parcelas?: number
          parcela_minima?: number
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          desconto_avista_pct?: number
          desconto_parcelado_pct?: number
          folder_id?: string | null
          hora_fim?: number
          hora_inicio?: number
          id?: string
          limite_msgs_dia?: number
          max_parcelas?: number
          parcela_minima?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "meta_ia_config_folder_id_fkey"
            columns: ["folder_id"]
            isOneToOne: false
            referencedRelation: "meta_inbox_folders"
            referencedColumns: ["id"]
          },
        ]
      }
      meta_ia_contatos_emergencia: {
        Row: {
          ativo: boolean
          created_at: string
          id: string
          nome: string
          telefone: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          id?: string
          nome?: string
          telefone: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          id?: string
          nome?: string
          telefone?: string
          updated_at?: string
        }
        Relationships: []
      }
      meta_ia_conversas_estado: {
        Row: {
          aguardando_humano: boolean
          contato_id: string
          contexto: NonNullable<Json>
          cpf: string | null
          created_at: string
          etapa: string
          id: string
          msgs_dia: string
          msgs_hoje: number
          telefone: string
          ultima_msg_em: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          aguardando_humano?: boolean
          contato_id: string
          contexto?: NonNullable<Json>
          cpf?: string | null
          created_at?: string
          etapa?: string
          id?: string
          msgs_dia?: string
          msgs_hoje?: number
          telefone: string
          ultima_msg_em?: string | null
          updated_at?: string
        }
        Update: {
          aguardando_humano?: boolean
          contato_id?: string
          contexto?: NonNullable<Json>
          cpf?: string | null
          created_at?: string
          etapa?: string
          id?: string
          msgs_dia?: string
          msgs_hoje?: number
          telefone?: string
          ultima_msg_em?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "meta_ia_conversas_estado_contato_id_fkey"
            columns: ["contato_id"]
            isOneToOne: true
            referencedRelation: "meta_whatsapp_contatos"
            referencedColumns: ["id"]
          },
        ]
      }
      meta_ia_templates: {
        Row: {
          ativo: boolean
          created_at: string
          descricao: string
          etapa: string
          id: string
          template: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          descricao?: string
          etapa: string
          id?: string
          template: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          descricao?: string
          etapa?: string
          id?: string
          template?: string
          updated_at?: string
        }
        Relationships: []
      }
      meta_inbox_default_members: {
        Row: {
          admin: boolean
          criado_em: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          admin?: boolean
          criado_em?: string
          user_id: string
        }
        Update: {
          admin?: boolean
          criado_em?: string
          user_id?: string
        }
        Relationships: []
      }
      meta_inbox_faxina_estado: {
        Row: {
          concluido: boolean
          cursor_em: string | null
          cursor_id: string | null
          duracao_ms: number
          examinadas: number
          executado_em: string | null
          id: boolean
          mensagens_removidas: number
          protegidas: number
          referencia: string
          removidas: number
          simulacao: boolean
          total_removidas: number
        }
        ComputedFields: never
        Insert: {
          concluido?: boolean
          cursor_em?: string | null
          cursor_id?: string | null
          duracao_ms?: number
          examinadas?: number
          executado_em?: string | null
          id?: boolean
          mensagens_removidas?: number
          protegidas?: number
          referencia?: string
          removidas?: number
          simulacao?: boolean
          total_removidas?: number
        }
        Update: {
          concluido?: boolean
          cursor_em?: string | null
          cursor_id?: string | null
          duracao_ms?: number
          examinadas?: number
          executado_em?: string | null
          id?: boolean
          mensagens_removidas?: number
          protegidas?: number
          referencia?: string
          removidas?: number
          simulacao?: boolean
          total_removidas?: number
        }
        Relationships: []
      }
      meta_inbox_folder_credores: {
        Row: {
          ativo: boolean
          created_at: string
          folder_id: string
          id: string
          nome: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          folder_id: string
          id?: string
          nome: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          folder_id?: string
          id?: string
          nome?: string
          updated_at?: string
        }
        Relationships: []
      }
      meta_inbox_folder_etiquetas: {
        Row: {
          ativa: boolean
          atualizado_em: string
          cor: string | null
          criado_em: string
          criado_por: string | null
          etiqueta_id: string
          exclusiva: boolean
          folder_id: string
          nome: string | null
        }
        ComputedFields: never
        Insert: {
          ativa?: boolean
          atualizado_em?: string
          cor?: string | null
          criado_em?: string
          criado_por?: string | null
          etiqueta_id: string
          exclusiva?: boolean
          folder_id: string
          nome?: string | null
        }
        Update: {
          ativa?: boolean
          atualizado_em?: string
          cor?: string | null
          criado_em?: string
          criado_por?: string | null
          etiqueta_id?: string
          exclusiva?: boolean
          folder_id?: string
          nome?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "meta_inbox_folder_etiquetas_etiqueta_id_fkey"
            columns: ["etiqueta_id"]
            isOneToOne: false
            referencedRelation: "meta_whatsapp_etiquetas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meta_inbox_folder_etiquetas_folder_id_fkey"
            columns: ["folder_id"]
            isOneToOne: false
            referencedRelation: "meta_inbox_folders"
            referencedColumns: ["id"]
          },
        ]
      }
      meta_inbox_folder_iago_janela: {
        Row: {
          ativo: boolean
          created_at: string
          fim_semana_24h: boolean
          folder_id: string
          hora_fim: string
          hora_inicio: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          fim_semana_24h?: boolean
          folder_id: string
          hora_fim?: string
          hora_inicio?: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          fim_semana_24h?: boolean
          folder_id?: string
          hora_fim?: string
          hora_inicio?: string
          updated_at?: string
        }
        Relationships: []
      }
      meta_inbox_folder_members: {
        Row: {
          admin: boolean
          created_at: string
          folder_id: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          admin?: boolean
          created_at?: string
          folder_id: string
          id?: string
          user_id: string
        }
        Update: {
          admin?: boolean
          created_at?: string
          folder_id?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "meta_inbox_folder_members_folder_id_fkey"
            columns: ["folder_id"]
            isOneToOne: false
            referencedRelation: "meta_inbox_folders"
            referencedColumns: ["id"]
          },
        ]
      }
      meta_inbox_folders: {
        Row: {
          cor: string
          created_at: string
          id: string
          nome: string
          owner_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cor?: string
          created_at?: string
          id?: string
          nome: string
          owner_id: string
          updated_at?: string
        }
        Update: {
          cor?: string
          created_at?: string
          id?: string
          nome?: string
          owner_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      meta_inbox_limpeza_estado: {
        Row: {
          cursor_em: string | null
          cursor_id: string | null
          duracao_ms: number
          examinadas: number
          executado_em: string | null
          id: boolean
          mensagens_removidas: number
          protegidas: number
          removidas: number
          total_removidas: number
        }
        ComputedFields: never
        Insert: {
          cursor_em?: string | null
          cursor_id?: string | null
          duracao_ms?: number
          examinadas?: number
          executado_em?: string | null
          id?: boolean
          mensagens_removidas?: number
          protegidas?: number
          removidas?: number
          total_removidas?: number
        }
        Update: {
          cursor_em?: string | null
          cursor_id?: string | null
          duracao_ms?: number
          examinadas?: number
          executado_em?: string | null
          id?: boolean
          mensagens_removidas?: number
          protegidas?: number
          removidas?: number
          total_removidas?: number
        }
        Relationships: []
      }
      meta_instance_daily_metrics: {
        Row: {
          atualizado_em: string
          bloqueadas: number
          criado_em: string
          data: string
          entregues: number
          enviadas: number
          falharam: number
          id: string
          inbound: number
          instancia_id: string
          lidas: number
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          bloqueadas?: number
          criado_em?: string
          data: string
          entregues?: number
          enviadas?: number
          falharam?: number
          id?: string
          inbound?: number
          instancia_id: string
          lidas?: number
          tenant_id?: string
        }
        Update: {
          atualizado_em?: string
          bloqueadas?: number
          criado_em?: string
          data?: string
          entregues?: number
          enviadas?: number
          falharam?: number
          id?: string
          inbound?: number
          instancia_id?: string
          lidas?: number
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "meta_instance_daily_metrics_instancia_id_fkey"
            columns: ["instancia_id"]
            isOneToOne: false
            referencedRelation: "meta_whatsapp_instances"
            referencedColumns: ["id"]
          },
        ]
      }
      meta_instance_freio_diario: {
        Row: {
          atualizado_em: string
          dia: string
          enviados: number
          guardiao_atualizado_em: string | null
          guardiao_faixa: string | null
          guardiao_fator: number | null
          guardiao_resposta_pct: number | null
          instancia_id: string
          liberado_manual: boolean
          motivo_reducao: string | null
          nao_lidas_pct: number | null
          resposta_pct: number | null
          tenant_id: string
          teto_efetivo: number
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          dia?: string
          enviados?: number
          guardiao_atualizado_em?: string | null
          guardiao_faixa?: string | null
          guardiao_fator?: number | null
          guardiao_resposta_pct?: number | null
          instancia_id: string
          liberado_manual?: boolean
          motivo_reducao?: string | null
          nao_lidas_pct?: number | null
          resposta_pct?: number | null
          tenant_id?: string
          teto_efetivo?: number
        }
        Update: {
          atualizado_em?: string
          dia?: string
          enviados?: number
          guardiao_atualizado_em?: string | null
          guardiao_faixa?: string | null
          guardiao_fator?: number | null
          guardiao_resposta_pct?: number | null
          instancia_id?: string
          liberado_manual?: boolean
          motivo_reducao?: string | null
          nao_lidas_pct?: number | null
          resposta_pct?: number | null
          tenant_id?: string
          teto_efetivo?: number
        }
        Relationships: [
          {
            foreignKeyName: "meta_instance_freio_diario_instancia_id_fkey"
            columns: ["instancia_id"]
            isOneToOne: false
            referencedRelation: "meta_whatsapp_instances"
            referencedColumns: ["id"]
          },
        ]
      }
      meta_instance_pagamentos: {
        Row: {
          criado_em: string
          data_transacao: string
          id: string
          instance_id: string
          numero_referencia: string
          status: string
          tenant_id: string
          user_id: string
          valor_brl: number | null
          valor_usd: number
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          data_transacao: string
          id?: string
          instance_id: string
          numero_referencia: string
          status?: string
          tenant_id?: string
          user_id: string
          valor_brl?: number | null
          valor_usd?: number
        }
        Update: {
          criado_em?: string
          data_transacao?: string
          id?: string
          instance_id?: string
          numero_referencia?: string
          status?: string
          tenant_id?: string
          user_id?: string
          valor_brl?: number | null
          valor_usd?: number
        }
        Relationships: [
          {
            foreignKeyName: "meta_instance_pagamentos_instance_id_fkey"
            columns: ["instance_id"]
            isOneToOne: false
            referencedRelation: "meta_whatsapp_instances"
            referencedColumns: ["id"]
          },
        ]
      }
      meta_instance_parceiros: {
        Row: {
          criado_em: string
          instancia_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          instancia_id: string
          user_id: string
        }
        Update: {
          criado_em?: string
          instancia_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "meta_instance_parceiros_instancia_id_fkey"
            columns: ["instancia_id"]
            isOneToOne: false
            referencedRelation: "meta_whatsapp_instances"
            referencedColumns: ["id"]
          },
        ]
      }
      meta_lembrete_config: {
        Row: {
          ativo: boolean
          atualizado_em: string
          criado_em: string
          hora_inicio: string
          id: string
          instancia_ids: string[]
          max_seg: number
          min_seg: number
          notificar_telefones: string[]
          template_id_d0: string | null
          template_id_d3: string | null
          tenant_id: string
          ultima_execucao: string | null
          variaveis_map_d0: NonNullable<Json>
          variaveis_map_d3: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          atualizado_em?: string
          criado_em?: string
          hora_inicio?: string
          id?: string
          instancia_ids?: string[]
          max_seg?: number
          min_seg?: number
          notificar_telefones?: string[]
          template_id_d0?: string | null
          template_id_d3?: string | null
          tenant_id?: string
          ultima_execucao?: string | null
          variaveis_map_d0?: NonNullable<Json>
          variaveis_map_d3?: NonNullable<Json>
        }
        Update: {
          ativo?: boolean
          atualizado_em?: string
          criado_em?: string
          hora_inicio?: string
          id?: string
          instancia_ids?: string[]
          max_seg?: number
          min_seg?: number
          notificar_telefones?: string[]
          template_id_d0?: string | null
          template_id_d3?: string | null
          tenant_id?: string
          ultima_execucao?: string | null
          variaveis_map_d0?: NonNullable<Json>
          variaveis_map_d3?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "meta_lembrete_config_template_id_d0_fkey"
            columns: ["template_id_d0"]
            isOneToOne: false
            referencedRelation: "meta_whatsapp_templates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meta_lembrete_config_template_id_d3_fkey"
            columns: ["template_id_d3"]
            isOneToOne: false
            referencedRelation: "meta_whatsapp_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      meta_lembrete_log: {
        Row: {
          acordo_id: string | null
          criado_em: string
          data_ref: string
          erro: string | null
          id: string
          instancia_id: string | null
          instancia_nome: string | null
          pagamento_id: string | null
          sucesso: boolean
          telefone: string | null
          tenant_id: string
          tipo: string
          user_id: string | null
          wa_message_id: string | null
        }
        ComputedFields: never
        Insert: {
          acordo_id?: string | null
          criado_em?: string
          data_ref: string
          erro?: string | null
          id?: string
          instancia_id?: string | null
          instancia_nome?: string | null
          pagamento_id?: string | null
          sucesso?: boolean
          telefone?: string | null
          tenant_id?: string
          tipo: string
          user_id?: string | null
          wa_message_id?: string | null
        }
        Update: {
          acordo_id?: string | null
          criado_em?: string
          data_ref?: string
          erro?: string | null
          id?: string
          instancia_id?: string | null
          instancia_nome?: string | null
          pagamento_id?: string | null
          sucesso?: boolean
          telefone?: string | null
          tenant_id?: string
          tipo?: string
          user_id?: string | null
          wa_message_id?: string | null
        }
        Relationships: []
      }
      meta_maps_aquecimento_consumidos: {
        Row: {
          instancia_id: string | null
          origem: string
          primeiro_uso_em: string
          telefone_sufixo: string
        }
        ComputedFields: never
        Insert: {
          instancia_id?: string | null
          origem: string
          primeiro_uso_em?: string
          telefone_sufixo: string
        }
        Update: {
          instancia_id?: string | null
          origem?: string
          primeiro_uso_em?: string
          telefone_sufixo?: string
        }
        Relationships: []
      }
      meta_mensagem_custos: {
        Row: {
          categoria: string
          contato_id: string | null
          created_at: string
          entregue_em: string | null
          fx_rate: number
          id: string
          instancia_id: string
          mensagem_id: string
          mes_referencia: string
          origem: string
          pricing_type: string | null
          status: string
          telefone: string | null
          updated_at: string
          user_id: string | null
          valor_brl: number
          valor_usd: number
          wa_message_id: string | null
        }
        ComputedFields: never
        Insert: {
          categoria?: string
          contato_id?: string | null
          created_at?: string
          entregue_em?: string | null
          fx_rate?: number
          id?: string
          instancia_id: string
          mensagem_id: string
          mes_referencia: string
          origem?: string
          pricing_type?: string | null
          status?: string
          telefone?: string | null
          updated_at?: string
          user_id?: string | null
          valor_brl?: number
          valor_usd?: number
          wa_message_id?: string | null
        }
        Update: {
          categoria?: string
          contato_id?: string | null
          created_at?: string
          entregue_em?: string | null
          fx_rate?: number
          id?: string
          instancia_id?: string
          mensagem_id?: string
          mes_referencia?: string
          origem?: string
          pricing_type?: string | null
          status?: string
          telefone?: string | null
          updated_at?: string
          user_id?: string | null
          valor_brl?: number
          valor_usd?: number
          wa_message_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "meta_mensagem_custos_contato_id_fkey"
            columns: ["contato_id"]
            isOneToOne: false
            referencedRelation: "meta_whatsapp_contatos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meta_mensagem_custos_instancia_id_fkey"
            columns: ["instancia_id"]
            isOneToOne: false
            referencedRelation: "meta_whatsapp_instances"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meta_mensagem_custos_mensagem_id_fkey"
            columns: ["mensagem_id"]
            isOneToOne: true
            referencedRelation: "meta_whatsapp_mensagens"
            referencedColumns: ["id"]
          },
        ]
      }
      meta_novo_mundo_config: {
        Row: {
          ativo: boolean
          atualizado_em: string
          lease_ate: string | null
          lease_token: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          atualizado_em?: string
          lease_ate?: string | null
          lease_token?: string | null
          user_id: string
        }
        Update: {
          ativo?: boolean
          atualizado_em?: string
          lease_ate?: string | null
          lease_token?: string | null
          user_id?: string
        }
        Relationships: []
      }
      meta_novo_mundo_contatos: {
        Row: {
          criado_em: string
          estado: string
          id: string
          log_id: string | null
          lote_id: string
          telefone: string
          telefone_sufixo: string
          user_id: string
          var1: string
          var2: string
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          estado?: string
          id?: string
          log_id?: string | null
          lote_id: string
          telefone: string
          telefone_sufixo: string
          user_id: string
          var1: string
          var2: string
        }
        Update: {
          criado_em?: string
          estado?: string
          id?: string
          log_id?: string | null
          lote_id?: string
          telefone?: string
          telefone_sufixo?: string
          user_id?: string
          var1?: string
          var2?: string
        }
        Relationships: [
          {
            foreignKeyName: "meta_novo_mundo_contatos_log_id_fkey"
            columns: ["log_id"]
            isOneToOne: false
            referencedRelation: "meta_recuperacao_log"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meta_novo_mundo_contatos_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "meta_novo_mundo_lotes"
            referencedColumns: ["id"]
          },
        ]
      }
      meta_novo_mundo_lotes: {
        Row: {
          adicionados: number
          arquivo: string
          autorizacao: string
          autorizado_em: string
          criado_em: string
          descartados: number
          id: string
          recebido: number
          resumo: NonNullable<Json>
          user_id: string
        }
        ComputedFields: never
        Insert: {
          adicionados: number
          arquivo: string
          autorizacao: string
          autorizado_em?: string
          criado_em?: string
          descartados: number
          id?: string
          recebido: number
          resumo?: NonNullable<Json>
          user_id: string
        }
        Update: {
          adicionados?: number
          arquivo?: string
          autorizacao?: string
          autorizado_em?: string
          criado_em?: string
          descartados?: number
          id?: string
          recebido?: number
          resumo?: NonNullable<Json>
          user_id?: string
        }
        Relationships: []
      }
      meta_partner_client_users: {
        Row: {
          cliente_id: string
          criado_em: string
          papel: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cliente_id: string
          criado_em?: string
          papel?: string
          user_id: string
        }
        Update: {
          cliente_id?: string
          criado_em?: string
          papel?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "meta_partner_client_users_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "meta_partner_clients"
            referencedColumns: ["id"]
          },
        ]
      }
      meta_partner_clients: {
        Row: {
          access_token: string | null
          ativo: boolean
          atualizado_em: string
          criado_em: string
          documento: string | null
          id: string
          meta_app_id: string | null
          meta_business_id: string | null
          meta_system_user_id: string | null
          nome: string
          refresh_token: string | null
          responsavel_email: string | null
          responsavel_nome: string | null
          responsavel_telefone: string | null
          token_expira_em: string | null
        }
        ComputedFields: never
        Insert: {
          access_token?: string | null
          ativo?: boolean
          atualizado_em?: string
          criado_em?: string
          documento?: string | null
          id?: string
          meta_app_id?: string | null
          meta_business_id?: string | null
          meta_system_user_id?: string | null
          nome: string
          refresh_token?: string | null
          responsavel_email?: string | null
          responsavel_nome?: string | null
          responsavel_telefone?: string | null
          token_expira_em?: string | null
        }
        Update: {
          access_token?: string | null
          ativo?: boolean
          atualizado_em?: string
          criado_em?: string
          documento?: string | null
          id?: string
          meta_app_id?: string | null
          meta_business_id?: string | null
          meta_system_user_id?: string | null
          nome?: string
          refresh_token?: string | null
          responsavel_email?: string | null
          responsavel_nome?: string | null
          responsavel_telefone?: string | null
          token_expira_em?: string | null
        }
        Relationships: []
      }
      meta_qualidade_recuperacao_ciclos: {
        Row: {
          aquecimento_ativado_em: string | null
          atualizado_em: string
          caiu_em: string
          criado_em: string
          envios_google_maps_aceitos: number
          envios_recuperacao_aceitos: number
          envios_uazapi_aceitos: number
          id: string
          instancia_id: string
          precisao: string
          primeiro_envio_recuperacao_em: string | null
          primeiro_envio_uazapi_em: string | null
          qualidade_origem: string
          respostas_recuperacao: number
          user_id: string
          voltou_green_em: string | null
        }
        ComputedFields: never
        Insert: {
          aquecimento_ativado_em?: string | null
          atualizado_em?: string
          caiu_em: string
          criado_em?: string
          envios_google_maps_aceitos?: number
          envios_recuperacao_aceitos?: number
          envios_uazapi_aceitos?: number
          id?: string
          instancia_id: string
          precisao?: string
          primeiro_envio_recuperacao_em?: string | null
          primeiro_envio_uazapi_em?: string | null
          qualidade_origem: string
          respostas_recuperacao?: number
          user_id: string
          voltou_green_em?: string | null
        }
        Update: {
          aquecimento_ativado_em?: string | null
          atualizado_em?: string
          caiu_em?: string
          criado_em?: string
          envios_google_maps_aceitos?: number
          envios_recuperacao_aceitos?: number
          envios_uazapi_aceitos?: number
          id?: string
          instancia_id?: string
          precisao?: string
          primeiro_envio_recuperacao_em?: string | null
          primeiro_envio_uazapi_em?: string | null
          qualidade_origem?: string
          respostas_recuperacao?: number
          user_id?: string
          voltou_green_em?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "meta_qualidade_recuperacao_ciclos_instancia_id_fkey"
            columns: ["instancia_id"]
            isOneToOne: false
            referencedRelation: "meta_whatsapp_instances"
            referencedColumns: ["id"]
          },
        ]
      }
      meta_qualificacao_auto_config: {
        Row: {
          ativo: boolean
          atualizado_em: string
          motivo_pausa: string | null
          owner_id: string
          pausado: boolean
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          atualizado_em?: string
          motivo_pausa?: string | null
          owner_id: string
          pausado?: boolean
        }
        Update: {
          ativo?: boolean
          atualizado_em?: string
          motivo_pausa?: string | null
          owner_id?: string
          pausado?: boolean
        }
        Relationships: []
      }
      meta_qualificacao_auto_estado: {
        Row: {
          atualizado_em: string
          contato_id: string
          erro: string | null
          evidencia: string | null
          lease_ate: string | null
          lease_id: string | null
          mensagem_id: string | null
          processada: number
          qualificacao: string | null
          status: string
          token: string
          versao: number
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          contato_id: string
          erro?: string | null
          evidencia?: string | null
          lease_ate?: string | null
          lease_id?: string | null
          mensagem_id?: string | null
          processada?: number
          qualificacao?: string | null
          status?: string
          token?: string
          versao?: number
        }
        Update: {
          atualizado_em?: string
          contato_id?: string
          erro?: string | null
          evidencia?: string | null
          lease_ate?: string | null
          lease_id?: string | null
          mensagem_id?: string | null
          processada?: number
          qualificacao?: string | null
          status?: string
          token?: string
          versao?: number
        }
        Relationships: [
          {
            foreignKeyName: "meta_qualificacao_auto_estado_contato_id_fkey"
            columns: ["contato_id"]
            isOneToOne: true
            referencedRelation: "meta_whatsapp_contatos"
            referencedColumns: ["id"]
          },
        ]
      }
      meta_qualificacao_caixa: {
        Row: {
          alerta_espera_ativo: boolean
          ativo: boolean
          folder_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          alerta_espera_ativo?: boolean
          ativo?: boolean
          folder_id: string
          updated_at?: string
        }
        Update: {
          alerta_espera_ativo?: boolean
          ativo?: boolean
          folder_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      meta_qualificacoes: {
        Row: {
          ativo: boolean
          cor: string
          created_at: string
          id: string
          nome: string
          ordem: number
          parent_id: string | null
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          cor?: string
          created_at?: string
          id?: string
          nome: string
          ordem?: number
          parent_id?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          ativo?: boolean
          cor?: string
          created_at?: string
          id?: string
          nome?: string
          ordem?: number
          parent_id?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "meta_qualificacoes_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "meta_qualificacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      meta_recuperacao_cadastral_config: {
        Row: {
          ativo: boolean
          criado_em: string
          custo_autorizado_em: string | null
          custo_autorizado_por: string | null
          custo_limite_diario_brl: number | null
          reposicao_em: string | null
          reposicao_resultado: Json | null
          reposicao_token: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          criado_em?: string
          custo_autorizado_em?: string | null
          custo_autorizado_por?: string | null
          custo_limite_diario_brl?: number | null
          reposicao_em?: string | null
          reposicao_resultado?: Json | null
          reposicao_token?: string | null
          user_id: string
        }
        Update: {
          ativo?: boolean
          criado_em?: string
          custo_autorizado_em?: string | null
          custo_autorizado_por?: string | null
          custo_limite_diario_brl?: number | null
          reposicao_em?: string | null
          reposicao_resultado?: Json | null
          reposicao_token?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "meta_recuperacao_cadastral_config_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      meta_recuperacao_cadastral_destinos: {
        Row: {
          autorizacao_origem: string | null
          autorizado_em: string | null
          bloqueado_em: string | null
          consumido_em: string | null
          criado_em: string
          destino_instancia_id: string | null
          fonte: string
          lead_id: string | null
          nome_empresa: string
          telefone: string
          telefone_sufixo: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          autorizacao_origem?: string | null
          autorizado_em?: string | null
          bloqueado_em?: string | null
          consumido_em?: string | null
          criado_em?: string
          destino_instancia_id?: string | null
          fonte: string
          lead_id?: string | null
          nome_empresa: string
          telefone: string
          telefone_sufixo: string
          user_id: string
        }
        Update: {
          autorizacao_origem?: string | null
          autorizado_em?: string | null
          bloqueado_em?: string | null
          consumido_em?: string | null
          criado_em?: string
          destino_instancia_id?: string | null
          fonte?: string
          lead_id?: string | null
          nome_empresa?: string
          telefone?: string
          telefone_sufixo?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "meta_recuperacao_cadastral_destinos_destino_instancia_id_fkey"
            columns: ["destino_instancia_id"]
            isOneToOne: false
            referencedRelation: "meta_whatsapp_instances"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meta_recuperacao_cadastral_destinos_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "google_maps_leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meta_recuperacao_cadastral_destinos_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      meta_recuperacao_log: {
        Row: {
          agradecimento_claim_em: string | null
          agradecimento_erro: string | null
          agradecimento_wamid: string | null
          cadastral: boolean
          contato_id: string | null
          created_at: string
          custo_reservado_brl: number | null
          destino_instancia_id: string | null
          destino_telefone: string | null
          dia: string
          entregue_em: string | null
          enviado_em: string
          erro: string | null
          fonte: string | null
          id: string
          instancia_id: string
          lead_id: string | null
          lido_em: string | null
          nome_empresa: string | null
          resposta_em: string | null
          resposta_tipo: string | null
          status: string
          telefone_sufixo: string | null
          tipo: string
          variaveis: Json | null
          wamid: string | null
        }
        ComputedFields: never
        Insert: {
          agradecimento_claim_em?: string | null
          agradecimento_erro?: string | null
          agradecimento_wamid?: string | null
          cadastral?: boolean
          contato_id?: string | null
          created_at?: string
          custo_reservado_brl?: number | null
          destino_instancia_id?: string | null
          destino_telefone?: string | null
          dia?: string
          entregue_em?: string | null
          enviado_em?: string
          erro?: string | null
          fonte?: string | null
          id?: string
          instancia_id: string
          lead_id?: string | null
          lido_em?: string | null
          nome_empresa?: string | null
          resposta_em?: string | null
          resposta_tipo?: string | null
          status?: string
          telefone_sufixo?: string | null
          tipo?: string
          variaveis?: Json | null
          wamid?: string | null
        }
        Update: {
          agradecimento_claim_em?: string | null
          agradecimento_erro?: string | null
          agradecimento_wamid?: string | null
          cadastral?: boolean
          contato_id?: string | null
          created_at?: string
          custo_reservado_brl?: number | null
          destino_instancia_id?: string | null
          destino_telefone?: string | null
          dia?: string
          entregue_em?: string | null
          enviado_em?: string
          erro?: string | null
          fonte?: string | null
          id?: string
          instancia_id?: string
          lead_id?: string | null
          lido_em?: string | null
          nome_empresa?: string | null
          resposta_em?: string | null
          resposta_tipo?: string | null
          status?: string
          telefone_sufixo?: string | null
          tipo?: string
          variaveis?: Json | null
          wamid?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "meta_recuperacao_log_contato_id_fkey"
            columns: ["contato_id"]
            isOneToOne: false
            referencedRelation: "meta_whatsapp_contatos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meta_recuperacao_log_destino_instancia_id_fkey"
            columns: ["destino_instancia_id"]
            isOneToOne: false
            referencedRelation: "meta_whatsapp_instances"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meta_recuperacao_log_instancia_id_fkey"
            columns: ["instancia_id"]
            isOneToOne: false
            referencedRelation: "meta_whatsapp_instances"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meta_recuperacao_log_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "google_maps_leads"
            referencedColumns: ["id"]
          },
        ]
      }
      meta_tarifas_mensagem: {
        Row: {
          categoria: string
          created_at: string
          franquia_mensal: number
          id: string
          pais: string
          valor_brl: number
          valor_usd: number | null
          vigencia_inicio: string
        }
        ComputedFields: never
        Insert: {
          categoria: string
          created_at?: string
          franquia_mensal?: number
          id?: string
          pais: string
          valor_brl: number
          valor_usd?: number | null
          vigencia_inicio: string
        }
        Update: {
          categoria?: string
          created_at?: string
          franquia_mensal?: number
          id?: string
          pais?: string
          valor_brl?: number
          valor_usd?: number | null
          vigencia_inicio?: string
        }
        Relationships: []
      }
      meta_template_daily_reservations: {
        Row: {
          atualizado_em: string
          criado_em: string
          detalhe: string | null
          dia_brt: string
          id: string
          instancia_id: string
          origem: string
          slot: number
          status: string
          template_mestre_id: string
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          criado_em?: string
          detalhe?: string | null
          dia_brt: string
          id?: string
          instancia_id: string
          origem?: string
          slot: number
          status?: string
          template_mestre_id: string
        }
        Update: {
          atualizado_em?: string
          criado_em?: string
          detalhe?: string | null
          dia_brt?: string
          id?: string
          instancia_id?: string
          origem?: string
          slot?: number
          status?: string
          template_mestre_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "meta_template_daily_reservations_instancia_id_fkey"
            columns: ["instancia_id"]
            isOneToOne: false
            referencedRelation: "meta_whatsapp_instances"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meta_template_daily_reservations_template_mestre_id_fkey"
            columns: ["template_mestre_id"]
            isOneToOne: false
            referencedRelation: "meta_templates_mestre"
            referencedColumns: ["id"]
          },
        ]
      }
      meta_template_ideias: {
        Row: {
          atualizado_em: string
          bm_id: string | null
          botoes: NonNullable<Json>
          categoria: string
          corpo: string
          criado_em: string
          criado_por: string | null
          id: string
          idioma: string
          justificativa: string | null
          nome_sugerido: string
          status: string
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          bm_id?: string | null
          botoes?: NonNullable<Json>
          categoria?: string
          corpo: string
          criado_em?: string
          criado_por?: string | null
          id?: string
          idioma?: string
          justificativa?: string | null
          nome_sugerido: string
          status?: string
        }
        Update: {
          atualizado_em?: string
          bm_id?: string | null
          botoes?: NonNullable<Json>
          categoria?: string
          corpo?: string
          criado_em?: string
          criado_por?: string | null
          id?: string
          idioma?: string
          justificativa?: string | null
          nome_sugerido?: string
          status?: string
        }
        Relationships: []
      }
      meta_template_pacing: {
        Row: {
          lease_token: string | null
          lease_until: string | null
          next_allowed_at: string
          scope_key: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          lease_token?: string | null
          lease_until?: string | null
          next_allowed_at?: string
          scope_key: string
          updated_at?: string
        }
        Update: {
          lease_token?: string | null
          lease_until?: string | null
          next_allowed_at?: string
          scope_key?: string
          updated_at?: string
        }
        Relationships: []
      }
      meta_templates_instancia: {
        Row: {
          atualizado_em: string
          criado_em: string
          erro: string | null
          header_handle: string | null
          id: string
          instancia_id: string
          meta_template_id: string | null
          motivo_rejeicao: string | null
          phone_number_id: string | null
          proxima_verificacao_em: string | null
          status: string
          template_mestre_id: string
          tenant_id: string
          ultima_verificacao_em: string | null
          verificacoes: number
          waba_id: string | null
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          criado_em?: string
          erro?: string | null
          header_handle?: string | null
          id?: string
          instancia_id: string
          meta_template_id?: string | null
          motivo_rejeicao?: string | null
          phone_number_id?: string | null
          proxima_verificacao_em?: string | null
          status?: string
          template_mestre_id: string
          tenant_id?: string
          ultima_verificacao_em?: string | null
          verificacoes?: number
          waba_id?: string | null
        }
        Update: {
          atualizado_em?: string
          criado_em?: string
          erro?: string | null
          header_handle?: string | null
          id?: string
          instancia_id?: string
          meta_template_id?: string | null
          motivo_rejeicao?: string | null
          phone_number_id?: string | null
          proxima_verificacao_em?: string | null
          status?: string
          template_mestre_id?: string
          tenant_id?: string
          ultima_verificacao_em?: string | null
          verificacoes?: number
          waba_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "meta_templates_instancia_instancia_id_fkey"
            columns: ["instancia_id"]
            isOneToOne: false
            referencedRelation: "meta_whatsapp_instances"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meta_templates_instancia_template_mestre_id_fkey"
            columns: ["template_mestre_id"]
            isOneToOne: false
            referencedRelation: "meta_templates_mestre"
            referencedColumns: ["id"]
          },
        ]
      }
      meta_templates_lote_log: {
        Row: {
          criado_em: string
          detalhes: NonNullable<Json>
          falhas: number
          id: string
          sucessos: number
          template_mestre_id: string | null
          tenant_id: string
          total_instancias: number
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          detalhes?: NonNullable<Json>
          falhas?: number
          id?: string
          sucessos?: number
          template_mestre_id?: string | null
          tenant_id?: string
          total_instancias?: number
          usuario_id?: string | null
        }
        Update: {
          criado_em?: string
          detalhes?: NonNullable<Json>
          falhas?: number
          id?: string
          sucessos?: number
          template_mestre_id?: string | null
          tenant_id?: string
          total_instancias?: number
          usuario_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "meta_templates_lote_log_template_mestre_id_fkey"
            columns: ["template_mestre_id"]
            isOneToOne: false
            referencedRelation: "meta_templates_mestre"
            referencedColumns: ["id"]
          },
        ]
      }
      meta_templates_mestre: {
        Row: {
          atualizado_em: string
          botoes: NonNullable<Json>
          cabecalho_media_mime: string | null
          cabecalho_media_url: string | null
          cabecalho_texto: string | null
          cabecalho_tipo: string | null
          categoria: string
          categoria_meta: string | null
          corpo: string
          criado_em: string
          criado_por: string | null
          exemplo: NonNullable<Json>
          id: string
          idioma: string
          injetar_em_novos: boolean
          nome: string
          reclassificado_marketing: boolean
          rodape: string | null
          tenant_id: string
          usar_em_leads: boolean
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          botoes?: NonNullable<Json>
          cabecalho_media_mime?: string | null
          cabecalho_media_url?: string | null
          cabecalho_texto?: string | null
          cabecalho_tipo?: string | null
          categoria: string
          categoria_meta?: string | null
          corpo: string
          criado_em?: string
          criado_por?: string | null
          exemplo?: NonNullable<Json>
          id?: string
          idioma?: string
          injetar_em_novos?: boolean
          nome: string
          reclassificado_marketing?: boolean
          rodape?: string | null
          tenant_id?: string
          usar_em_leads?: boolean
        }
        Update: {
          atualizado_em?: string
          botoes?: NonNullable<Json>
          cabecalho_media_mime?: string | null
          cabecalho_media_url?: string | null
          cabecalho_texto?: string | null
          cabecalho_tipo?: string | null
          categoria?: string
          categoria_meta?: string | null
          corpo?: string
          criado_em?: string
          criado_por?: string | null
          exemplo?: NonNullable<Json>
          id?: string
          idioma?: string
          injetar_em_novos?: boolean
          nome?: string
          reclassificado_marketing?: boolean
          rodape?: string | null
          tenant_id?: string
          usar_em_leads?: boolean
        }
        Relationships: []
      }
      meta_templates_onboarding_config: {
        Row: {
          ativo: boolean
          criado_em: string
          hora_fim: number
          hora_inicio: number
          id: number
          intervalo_max_seg: number
          intervalo_min_seg: number
          max_rejeicoes_seguidas: number
          qtd_dia_1: number
          qtd_dia_2: number
          qtd_dia_3: number
          qtd_dia_padrao: number
          sem_limite_diario: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          criado_em?: string
          hora_fim?: number
          hora_inicio?: number
          id?: number
          intervalo_max_seg?: number
          intervalo_min_seg?: number
          max_rejeicoes_seguidas?: number
          qtd_dia_1?: number
          qtd_dia_2?: number
          qtd_dia_3?: number
          qtd_dia_padrao?: number
          sem_limite_diario?: boolean
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          criado_em?: string
          hora_fim?: number
          hora_inicio?: number
          id?: number
          intervalo_max_seg?: number
          intervalo_min_seg?: number
          max_rejeicoes_seguidas?: number
          qtd_dia_1?: number
          qtd_dia_2?: number
          qtd_dia_3?: number
          qtd_dia_padrao?: number
          sem_limite_diario?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      meta_templates_onboarding_fila: {
        Row: {
          agendado_para: string
          criado_em: string
          enviado_em: string | null
          finalizado_em: string | null
          id: string
          instancia_id: string
          motivo: string | null
          prioridade: number
          status: string
          template_mestre_id: string
          tentativas: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          agendado_para?: string
          criado_em?: string
          enviado_em?: string | null
          finalizado_em?: string | null
          id?: string
          instancia_id: string
          motivo?: string | null
          prioridade?: number
          status?: string
          template_mestre_id: string
          tentativas?: number
          updated_at?: string
        }
        Update: {
          agendado_para?: string
          criado_em?: string
          enviado_em?: string | null
          finalizado_em?: string | null
          id?: string
          instancia_id?: string
          motivo?: string | null
          prioridade?: number
          status?: string
          template_mestre_id?: string
          tentativas?: number
          updated_at?: string
        }
        Relationships: []
      }
      meta_templates_sync_state: {
        Row: {
          failures: NonNullable<Json>
          id: boolean
          last_completed_at: string | null
          last_started_at: string | null
          last_success: boolean | null
          lock_expires_at: string | null
          processed_instances: number
          status: string
          synced_templates: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          failures?: NonNullable<Json>
          id?: boolean
          last_completed_at?: string | null
          last_started_at?: string | null
          last_success?: boolean | null
          lock_expires_at?: string | null
          processed_instances?: number
          status?: string
          synced_templates?: number
          updated_at?: string
        }
        Update: {
          failures?: NonNullable<Json>
          id?: boolean
          last_completed_at?: string | null
          last_started_at?: string | null
          last_success?: boolean | null
          lock_expires_at?: string | null
          processed_instances?: number
          status?: string
          synced_templates?: number
          updated_at?: string
        }
        Relationships: []
      }
      meta_webhook_tokens: {
        Row: {
          atualizado_em: string
          token: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          token: string
          user_id: string
        }
        Update: {
          atualizado_em?: string
          token?: string
          user_id?: string
        }
        Relationships: []
      }
      meta_whatsapp_config: {
        Row: {
          atualizado_em: string
          chave: string
          criado_em: string
          id: string
          tenant_id: string
          valor: string
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          chave: string
          criado_em?: string
          id?: string
          tenant_id?: string
          valor: string
        }
        Update: {
          atualizado_em?: string
          chave?: string
          criado_em?: string
          id?: string
          tenant_id?: string
          valor?: string
        }
        Relationships: []
      }
      meta_whatsapp_contato_etiquetas: {
        Row: {
          contato_id: string
          criado_em: string
          etiqueta_id: string
          id: string
          origem: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          contato_id: string
          criado_em?: string
          etiqueta_id: string
          id?: string
          origem?: string
          tenant_id?: string
        }
        Update: {
          contato_id?: string
          criado_em?: string
          etiqueta_id?: string
          id?: string
          origem?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "meta_whatsapp_contato_etiquetas_contato_id_fkey"
            columns: ["contato_id"]
            isOneToOne: false
            referencedRelation: "meta_whatsapp_contatos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meta_whatsapp_contato_etiquetas_etiqueta_id_fkey"
            columns: ["etiqueta_id"]
            isOneToOne: false
            referencedRelation: "meta_whatsapp_etiquetas"
            referencedColumns: ["id"]
          },
        ]
      }
      meta_whatsapp_contatos: {
        Row: {
          arquivado: boolean
          atualizado_em: string
          bsuid: string | null
          cpf: string | null
          cpf_confirmado_cpf: string | null
          cpf_confirmado_em: string | null
          cpf_confirmado_origem: string | null
          credor: string | null
          criado_em: string
          fixado: boolean
          folder_id: string | null
          historico_inicial_importado_em: string | null
          id: string
          instancia_id: string
          nao_lido: number
          nome: string | null
          nome_perfil: string | null
          origem_aquecimento: string | null
          prioridade_pagamento_em: string | null
          qualificacao_auto_em: string | null
          sla_dispensado_em: string | null
          telefone: string | null
          telefone_busca_invertido: string | null
          telefone_visivel: boolean
          tenant_id: string
          ultima_interacao_em: string | null
          ultima_mensagem: string | null
          ultima_mensagem_em: string | null
          ultima_msg_entrada_em: string | null
          ultima_msg_saida_em: string | null
          user_id: string
          wa_jid: string | null
          whatsapp_username: string | null
        }
        ComputedFields: never
        Insert: {
          arquivado?: boolean
          atualizado_em?: string
          bsuid?: string | null
          cpf?: string | null
          cpf_confirmado_cpf?: string | null
          cpf_confirmado_em?: string | null
          cpf_confirmado_origem?: string | null
          credor?: string | null
          criado_em?: string
          fixado?: boolean
          folder_id?: string | null
          historico_inicial_importado_em?: string | null
          id?: string
          instancia_id: string
          nao_lido?: number
          nome?: string | null
          nome_perfil?: string | null
          origem_aquecimento?: string | null
          prioridade_pagamento_em?: string | null
          qualificacao_auto_em?: string | null
          sla_dispensado_em?: string | null
          telefone?: string | null
          telefone_busca_invertido?: never
          telefone_visivel?: boolean
          tenant_id?: string
          ultima_interacao_em?: string | null
          ultima_mensagem?: string | null
          ultima_mensagem_em?: string | null
          ultima_msg_entrada_em?: string | null
          ultima_msg_saida_em?: string | null
          user_id: string
          wa_jid?: string | null
          whatsapp_username?: string | null
        }
        Update: {
          arquivado?: boolean
          atualizado_em?: string
          bsuid?: string | null
          cpf?: string | null
          cpf_confirmado_cpf?: string | null
          cpf_confirmado_em?: string | null
          cpf_confirmado_origem?: string | null
          credor?: string | null
          criado_em?: string
          fixado?: boolean
          folder_id?: string | null
          historico_inicial_importado_em?: string | null
          id?: string
          instancia_id?: string
          nao_lido?: number
          nome?: string | null
          nome_perfil?: string | null
          origem_aquecimento?: string | null
          prioridade_pagamento_em?: string | null
          qualificacao_auto_em?: string | null
          sla_dispensado_em?: string | null
          telefone?: string | null
          telefone_busca_invertido?: never
          telefone_visivel?: boolean
          tenant_id?: string
          ultima_interacao_em?: string | null
          ultima_mensagem?: string | null
          ultima_mensagem_em?: string | null
          ultima_msg_entrada_em?: string | null
          ultima_msg_saida_em?: string | null
          user_id?: string
          wa_jid?: string | null
          whatsapp_username?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "meta_whatsapp_contatos_folder_id_fkey"
            columns: ["folder_id"]
            isOneToOne: false
            referencedRelation: "meta_inbox_folders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meta_whatsapp_contatos_instancia_id_fkey"
            columns: ["instancia_id"]
            isOneToOne: false
            referencedRelation: "meta_whatsapp_instances"
            referencedColumns: ["id"]
          },
        ]
      }
      meta_whatsapp_envios_log: {
        Row: {
          bsuid: string | null
          enviado_em: string
          erro: string | null
          foi_gratis: boolean | null
          id: string
          instancia_id: string
          pricing_category: string | null
          pricing_type: string | null
          status: string
          telefone: string
          template_nome: string | null
          tenant_id: string
          user_id: string
          wa_message_id: string | null
        }
        ComputedFields: never
        Insert: {
          bsuid?: string | null
          enviado_em?: string
          erro?: string | null
          foi_gratis?: boolean | null
          id?: string
          instancia_id: string
          pricing_category?: string | null
          pricing_type?: string | null
          status?: string
          telefone: string
          template_nome?: string | null
          tenant_id?: string
          user_id: string
          wa_message_id?: string | null
        }
        Update: {
          bsuid?: string | null
          enviado_em?: string
          erro?: string | null
          foi_gratis?: boolean | null
          id?: string
          instancia_id?: string
          pricing_category?: string | null
          pricing_type?: string | null
          status?: string
          telefone?: string
          template_nome?: string | null
          tenant_id?: string
          user_id?: string
          wa_message_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "meta_whatsapp_envios_log_instancia_id_fkey"
            columns: ["instancia_id"]
            isOneToOne: false
            referencedRelation: "meta_whatsapp_instances"
            referencedColumns: ["id"]
          },
        ]
      }
      meta_whatsapp_etiquetas: {
        Row: {
          ativa: boolean
          atualizado_em: string
          cor: string
          criado_em: string
          id: string
          nome: string
          tenant_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          ativa?: boolean
          atualizado_em?: string
          cor?: string
          criado_em?: string
          id?: string
          nome: string
          tenant_id?: string
          user_id: string
        }
        Update: {
          ativa?: boolean
          atualizado_em?: string
          cor?: string
          criado_em?: string
          id?: string
          nome?: string
          tenant_id?: string
          user_id?: string
        }
        Relationships: []
      }
      meta_whatsapp_instances: {
        Row: {
          access_token: string | null
          aquecimento_meta_ativo: boolean
          aquecimento_qualidade_permitido: boolean
          ativo: boolean
          atualizado_em: string
          business_id: string | null
          certificado_limite_diario: number
          chamadas_habilitadas: boolean
          criado_em: string
          data_ativacao_api: string | null
          dias_green_consecutivos: number
          display_phone: string | null
          enviados_hoje: number
          estado_pool: string | null
          excluida_em: string | null
          excluida_por: string | null
          fase_rampup: string | null
          folder_padrao_fixo: boolean
          folder_padrao_id: string | null
          green_contado_dia: string | null
          id: string
          instancia_teste_aquecimento: boolean
          messaging_limit_manual: string | null
          messaging_limit_source: string | null
          messaging_limit_synced_at: string | null
          meta_bm_id: string | null
          meta_name_status: string | null
          meta_perfil_sync_em: string | null
          meta_profile_about: string | null
          meta_profile_pic_url: string | null
          meta_verified_name: string | null
          nome: string
          observacao: string | null
          partner_client_id: string | null
          pausa_automatica_ate: string | null
          pausa_automatica_motivo: string | null
          phone_number_id: string | null
          pool_fora_manual: boolean
          pool_fora_manual_em: string | null
          pool_fora_manual_por: string | null
          provider: string
          qualidade_leitura_erro: string | null
          qualidade_leitura_ok: boolean | null
          qualidade_liberada_em: string | null
          qualidade_liberada_manual: boolean
          quarentena_ate: string | null
          quarentena_motivo: string | null
          rajada_taxa_atual: number
          rajada_ultimo_ajuste_em: string | null
          rate_limit_ate: string | null
          recuperacao_ativa: boolean
          recuperacao_desde: string | null
          recuperacao_msgs_meta_dia: number | null
          recuperacao_proximo_envio_em: string | null
          recuperacao_ultimo_envio_em: string | null
          saude_ban_info: Json | null
          saude_checked_at: string | null
          saude_name_status: string | null
          saude_quality: string | null
          saude_raw: Json | null
          saude_restricoes: Json | null
          saude_status: string | null
          saude_throughput: Json | null
          saude_tier: string | null
          score_saude_cache: number | null
          templates_auto_copiar: boolean
          templates_auto_iniciado_em: string | null
          templates_auto_pausado_ate: string | null
          templates_auto_rejeicoes_seguidas: number
          templates_auto_status: string | null
          templates_resync_pendente: boolean
          tenant_id: string
          teste_aquecimento_ativado_em: string | null
          teste_aquecimento_ultimo_erro: string | null
          teste_aquecimento_validado_em: string | null
          teto_escada: number | null
          throughput_level: string | null
          tier_diario: number
          uazapi_instance_id: string | null
          ultimo_reset: string
          user_id: string
          waba_id: string | null
          webhook_callback_url: string | null
          webhook_perda_suspeita: Json | null
          webhook_reinscrito_em: string | null
          webhook_saude_status: string | null
          webhook_saude_verificado_em: string | null
          webhook_ultimo_erro: string | null
          webhook_verify_token: string | null
        }
        ComputedFields: never
        Insert: {
          access_token?: string | null
          aquecimento_meta_ativo?: boolean
          aquecimento_qualidade_permitido?: boolean
          ativo?: boolean
          atualizado_em?: string
          business_id?: string | null
          certificado_limite_diario?: number
          chamadas_habilitadas?: boolean
          criado_em?: string
          data_ativacao_api?: string | null
          dias_green_consecutivos?: number
          display_phone?: string | null
          enviados_hoje?: number
          estado_pool?: string | null
          excluida_em?: string | null
          excluida_por?: string | null
          fase_rampup?: string | null
          folder_padrao_fixo?: boolean
          folder_padrao_id?: string | null
          green_contado_dia?: string | null
          id?: string
          instancia_teste_aquecimento?: boolean
          messaging_limit_manual?: string | null
          messaging_limit_source?: string | null
          messaging_limit_synced_at?: string | null
          meta_bm_id?: string | null
          meta_name_status?: string | null
          meta_perfil_sync_em?: string | null
          meta_profile_about?: string | null
          meta_profile_pic_url?: string | null
          meta_verified_name?: string | null
          nome: string
          observacao?: string | null
          partner_client_id?: string | null
          pausa_automatica_ate?: string | null
          pausa_automatica_motivo?: string | null
          phone_number_id?: string | null
          pool_fora_manual?: boolean
          pool_fora_manual_em?: string | null
          pool_fora_manual_por?: string | null
          provider?: string
          qualidade_leitura_erro?: string | null
          qualidade_leitura_ok?: boolean | null
          qualidade_liberada_em?: string | null
          qualidade_liberada_manual?: boolean
          quarentena_ate?: string | null
          quarentena_motivo?: string | null
          rajada_taxa_atual?: number
          rajada_ultimo_ajuste_em?: string | null
          rate_limit_ate?: string | null
          recuperacao_ativa?: boolean
          recuperacao_desde?: string | null
          recuperacao_msgs_meta_dia?: number | null
          recuperacao_proximo_envio_em?: string | null
          recuperacao_ultimo_envio_em?: string | null
          saude_ban_info?: Json | null
          saude_checked_at?: string | null
          saude_name_status?: string | null
          saude_quality?: string | null
          saude_raw?: Json | null
          saude_restricoes?: Json | null
          saude_status?: string | null
          saude_throughput?: Json | null
          saude_tier?: string | null
          score_saude_cache?: number | null
          templates_auto_copiar?: boolean
          templates_auto_iniciado_em?: string | null
          templates_auto_pausado_ate?: string | null
          templates_auto_rejeicoes_seguidas?: number
          templates_auto_status?: string | null
          templates_resync_pendente?: boolean
          tenant_id?: string
          teste_aquecimento_ativado_em?: string | null
          teste_aquecimento_ultimo_erro?: string | null
          teste_aquecimento_validado_em?: string | null
          teto_escada?: number | null
          throughput_level?: string | null
          tier_diario?: number
          uazapi_instance_id?: string | null
          ultimo_reset?: string
          user_id: string
          waba_id?: string | null
          webhook_callback_url?: string | null
          webhook_perda_suspeita?: Json | null
          webhook_reinscrito_em?: string | null
          webhook_saude_status?: string | null
          webhook_saude_verificado_em?: string | null
          webhook_ultimo_erro?: string | null
          webhook_verify_token?: string | null
        }
        Update: {
          access_token?: string | null
          aquecimento_meta_ativo?: boolean
          aquecimento_qualidade_permitido?: boolean
          ativo?: boolean
          atualizado_em?: string
          business_id?: string | null
          certificado_limite_diario?: number
          chamadas_habilitadas?: boolean
          criado_em?: string
          data_ativacao_api?: string | null
          dias_green_consecutivos?: number
          display_phone?: string | null
          enviados_hoje?: number
          estado_pool?: string | null
          excluida_em?: string | null
          excluida_por?: string | null
          fase_rampup?: string | null
          folder_padrao_fixo?: boolean
          folder_padrao_id?: string | null
          green_contado_dia?: string | null
          id?: string
          instancia_teste_aquecimento?: boolean
          messaging_limit_manual?: string | null
          messaging_limit_source?: string | null
          messaging_limit_synced_at?: string | null
          meta_bm_id?: string | null
          meta_name_status?: string | null
          meta_perfil_sync_em?: string | null
          meta_profile_about?: string | null
          meta_profile_pic_url?: string | null
          meta_verified_name?: string | null
          nome?: string
          observacao?: string | null
          partner_client_id?: string | null
          pausa_automatica_ate?: string | null
          pausa_automatica_motivo?: string | null
          phone_number_id?: string | null
          pool_fora_manual?: boolean
          pool_fora_manual_em?: string | null
          pool_fora_manual_por?: string | null
          provider?: string
          qualidade_leitura_erro?: string | null
          qualidade_leitura_ok?: boolean | null
          qualidade_liberada_em?: string | null
          qualidade_liberada_manual?: boolean
          quarentena_ate?: string | null
          quarentena_motivo?: string | null
          rajada_taxa_atual?: number
          rajada_ultimo_ajuste_em?: string | null
          rate_limit_ate?: string | null
          recuperacao_ativa?: boolean
          recuperacao_desde?: string | null
          recuperacao_msgs_meta_dia?: number | null
          recuperacao_proximo_envio_em?: string | null
          recuperacao_ultimo_envio_em?: string | null
          saude_ban_info?: Json | null
          saude_checked_at?: string | null
          saude_name_status?: string | null
          saude_quality?: string | null
          saude_raw?: Json | null
          saude_restricoes?: Json | null
          saude_status?: string | null
          saude_throughput?: Json | null
          saude_tier?: string | null
          score_saude_cache?: number | null
          templates_auto_copiar?: boolean
          templates_auto_iniciado_em?: string | null
          templates_auto_pausado_ate?: string | null
          templates_auto_rejeicoes_seguidas?: number
          templates_auto_status?: string | null
          templates_resync_pendente?: boolean
          tenant_id?: string
          teste_aquecimento_ativado_em?: string | null
          teste_aquecimento_ultimo_erro?: string | null
          teste_aquecimento_validado_em?: string | null
          teto_escada?: number | null
          throughput_level?: string | null
          tier_diario?: number
          uazapi_instance_id?: string | null
          ultimo_reset?: string
          user_id?: string
          waba_id?: string | null
          webhook_callback_url?: string | null
          webhook_perda_suspeita?: Json | null
          webhook_reinscrito_em?: string | null
          webhook_saude_status?: string | null
          webhook_saude_verificado_em?: string | null
          webhook_ultimo_erro?: string | null
          webhook_verify_token?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "meta_whatsapp_instances_folder_padrao_id_fkey"
            columns: ["folder_padrao_id"]
            isOneToOne: false
            referencedRelation: "meta_inbox_folders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meta_whatsapp_instances_meta_bm_id_fkey"
            columns: ["meta_bm_id"]
            isOneToOne: false
            referencedRelation: "meta_business_managers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meta_whatsapp_instances_partner_client_id_fkey"
            columns: ["partner_client_id"]
            isOneToOne: false
            referencedRelation: "meta_partner_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meta_whatsapp_instances_uazapi_instance_id_fkey"
            columns: ["uazapi_instance_id"]
            isOneToOne: false
            referencedRelation: "user_whatsapp_instances"
            referencedColumns: ["id"]
          },
        ]
      }
      meta_whatsapp_mensagens: {
        Row: {
          apagada_para_mim: boolean
          bsuid: string | null
          contatos_payload: Json | null
          conteudo: string
          conteudo_citado: string | null
          criado_em: string
          direcao: string
          editada: boolean
          erro: string | null
          foi_gratis: boolean | null
          id: string
          instancia_id: string
          media_url: string | null
          origem_envio: string | null
          payload_diagnostico: Json | null
          pricing_category: string | null
          pricing_type: string | null
          status_envio: string
          telefone: string
          template_botoes: Json | null
          template_nome: string | null
          tenant_id: string
          timestamp_msg: string
          tipo_conteudo: string
          transcricao: string | null
          transcricao_status: string | null
          user_id: string
          wa_message_id: string | null
          wa_message_id_reply: string | null
        }
        ComputedFields: never
        Insert: {
          apagada_para_mim?: boolean
          bsuid?: string | null
          contatos_payload?: Json | null
          conteudo?: string
          conteudo_citado?: string | null
          criado_em?: string
          direcao: string
          editada?: boolean
          erro?: string | null
          foi_gratis?: boolean | null
          id?: string
          instancia_id: string
          media_url?: string | null
          origem_envio?: string | null
          payload_diagnostico?: Json | null
          pricing_category?: string | null
          pricing_type?: string | null
          status_envio?: string
          telefone: string
          template_botoes?: Json | null
          template_nome?: string | null
          tenant_id?: string
          timestamp_msg?: string
          tipo_conteudo?: string
          transcricao?: string | null
          transcricao_status?: string | null
          user_id: string
          wa_message_id?: string | null
          wa_message_id_reply?: string | null
        }
        Update: {
          apagada_para_mim?: boolean
          bsuid?: string | null
          contatos_payload?: Json | null
          conteudo?: string
          conteudo_citado?: string | null
          criado_em?: string
          direcao?: string
          editada?: boolean
          erro?: string | null
          foi_gratis?: boolean | null
          id?: string
          instancia_id?: string
          media_url?: string | null
          origem_envio?: string | null
          payload_diagnostico?: Json | null
          pricing_category?: string | null
          pricing_type?: string | null
          status_envio?: string
          telefone?: string
          template_botoes?: Json | null
          template_nome?: string | null
          tenant_id?: string
          timestamp_msg?: string
          tipo_conteudo?: string
          transcricao?: string | null
          transcricao_status?: string | null
          user_id?: string
          wa_message_id?: string | null
          wa_message_id_reply?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "meta_whatsapp_mensagens_instancia_id_fkey"
            columns: ["instancia_id"]
            isOneToOne: false
            referencedRelation: "meta_whatsapp_instances"
            referencedColumns: ["id"]
          },
        ]
      }
      meta_whatsapp_mensagens_rapidas: {
        Row: {
          atualizado_em: string
          audio_url: string | null
          botoes_choices: Json | null
          botoes_texto: string | null
          conteudo: string | null
          criado_em: string
          id: string
          ordem: number
          tenant_id: string
          tipo: string
          titulo: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          audio_url?: string | null
          botoes_choices?: Json | null
          botoes_texto?: string | null
          conteudo?: string | null
          criado_em?: string
          id?: string
          ordem?: number
          tenant_id?: string
          tipo?: string
          titulo: string
          user_id: string
        }
        Update: {
          atualizado_em?: string
          audio_url?: string | null
          botoes_choices?: Json | null
          botoes_texto?: string | null
          conteudo?: string | null
          criado_em?: string
          id?: string
          ordem?: number
          tenant_id?: string
          tipo?: string
          titulo?: string
          user_id?: string
        }
        Relationships: []
      }
      meta_whatsapp_templates: {
        Row: {
          body_text: string | null
          categoria: string | null
          habilitado_envio_massa: boolean
          id: string
          idioma: string
          instancia_id: string
          nome_template: string
          sincronizado_em: string
          status: string
          tenant_id: string
          variaveis: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          body_text?: string | null
          categoria?: string | null
          habilitado_envio_massa?: boolean
          id?: string
          idioma?: string
          instancia_id: string
          nome_template: string
          sincronizado_em?: string
          status?: string
          tenant_id?: string
          variaveis?: NonNullable<Json>
        }
        Update: {
          body_text?: string | null
          categoria?: string | null
          habilitado_envio_massa?: boolean
          id?: string
          idioma?: string
          instancia_id?: string
          nome_template?: string
          sincronizado_em?: string
          status?: string
          tenant_id?: string
          variaveis?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "meta_whatsapp_templates_instancia_id_fkey"
            columns: ["instancia_id"]
            isOneToOne: false
            referencedRelation: "meta_whatsapp_instances"
            referencedColumns: ["id"]
          },
        ]
      }
      metas_funcionarios: {
        Row: {
          atualizado_em: string
          criado_em: string
          id: string
          mes_ano: string
          user_id: string
          valor_meta: number
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          criado_em?: string
          id?: string
          mes_ano: string
          user_id: string
          valor_meta?: number
        }
        Update: {
          atualizado_em?: string
          criado_em?: string
          id?: string
          mes_ano?: string
          user_id?: string
          valor_meta?: number
        }
        Relationships: []
      }
      metas_mensais: {
        Row: {
          atualizado_em: string | null
          criado_em: string | null
          id: string
          mes_ano: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string | null
          criado_em?: string | null
          id?: string
          mes_ano: string
          valor?: number
        }
        Update: {
          atualizado_em?: string | null
          criado_em?: string | null
          id?: string
          mes_ano?: string
          valor?: number
        }
        Relationships: []
      }
      modelo_mensagem_estado: {
        Row: {
          atualizado_em: string
          clientes: NonNullable<Json>
          contatados: NonNullable<Json>
          desc_parcelado_global: number
          desc_vista_global: number
          parcelado_qtd_global: number | null
          user_id: string
          whatsapp_status: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          clientes?: NonNullable<Json>
          contatados?: NonNullable<Json>
          desc_parcelado_global?: number
          desc_vista_global?: number
          parcelado_qtd_global?: number | null
          user_id: string
          whatsapp_status?: NonNullable<Json>
        }
        Update: {
          atualizado_em?: string
          clientes?: NonNullable<Json>
          contatados?: NonNullable<Json>
          desc_parcelado_global?: number
          desc_vista_global?: number
          parcelado_qtd_global?: number | null
          user_id?: string
          whatsapp_status?: NonNullable<Json>
        }
        Relationships: []
      }
      modelo_mensagem_template: {
        Row: {
          created_at: string
          desconto_padrao: number
          desconto_padrao_2: number | null
          desconto_parcelado_padrao: number | null
          desconto_parcelado_padrao_2: number | null
          id: string
          parcelas_padrao: number
          parcelas_padrao_2: number | null
          template: string
          template_2: string | null
          template_odres_cred: string | null
          template_ume: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          desconto_padrao?: number
          desconto_padrao_2?: number | null
          desconto_parcelado_padrao?: number | null
          desconto_parcelado_padrao_2?: number | null
          id?: string
          parcelas_padrao?: number
          parcelas_padrao_2?: number | null
          template?: string
          template_2?: string | null
          template_odres_cred?: string | null
          template_ume?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          desconto_padrao?: number
          desconto_padrao_2?: number | null
          desconto_parcelado_padrao?: number | null
          desconto_parcelado_padrao_2?: number | null
          id?: string
          parcelas_padrao?: number
          parcelas_padrao_2?: number | null
          template?: string
          template_2?: string | null
          template_odres_cred?: string | null
          template_ume?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      notificacoes_config: {
        Row: {
          ativo: boolean
          atualizado_em: string
          criado_em: string
          id: string
          instancia_id: string | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          atualizado_em?: string
          criado_em?: string
          id?: string
          instancia_id?: string | null
        }
        Update: {
          ativo?: boolean
          atualizado_em?: string
          criado_em?: string
          id?: string
          instancia_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "notificacoes_config_instancia_id_fkey"
            columns: ["instancia_id"]
            isOneToOne: false
            referencedRelation: "user_whatsapp_instances"
            referencedColumns: ["id"]
          },
        ]
      }
      notificacoes_envios_log: {
        Row: {
          data_ref: string
          enviado_em: string
          erro: string | null
          id: string
          pagamento_id: string
          sucesso: boolean
          telefone: string | null
          tipo: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          data_ref: string
          enviado_em?: string
          erro?: string | null
          id?: string
          pagamento_id: string
          sucesso?: boolean
          telefone?: string | null
          tipo: string
          user_id: string
        }
        Update: {
          data_ref?: string
          enviado_em?: string
          erro?: string | null
          id?: string
          pagamento_id?: string
          sucesso?: boolean
          telefone?: string | null
          tipo?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notificacoes_envios_log_pagamento_id_fkey"
            columns: ["pagamento_id"]
            isOneToOne: false
            referencedRelation: "pagamentos"
            referencedColumns: ["id"]
          },
        ]
      }
      notificacoes_operador_telefone: {
        Row: {
          ativo: boolean
          atualizado_em: string
          criado_em: string
          id: string
          telefone: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          atualizado_em?: string
          criado_em?: string
          id?: string
          telefone: string
          user_id: string
        }
        Update: {
          ativo?: boolean
          atualizado_em?: string
          criado_em?: string
          id?: string
          telefone?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notificacoes_operador_telefone_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      objecao_catalogo: {
        Row: {
          ativo: boolean
          conversoes: number
          credor: string | null
          criado_em: string
          fixada: boolean
          id: string
          objecao_chave: string
          origem: string
          resposta: string
          score: number
          updated_at: string
          usos: number
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          conversoes?: number
          credor?: string | null
          criado_em?: string
          fixada?: boolean
          id?: string
          objecao_chave: string
          origem?: string
          resposta: string
          score?: number
          updated_at?: string
          usos?: number
        }
        Update: {
          ativo?: boolean
          conversoes?: number
          credor?: string | null
          criado_em?: string
          fixada?: boolean
          id?: string
          objecao_chave?: string
          origem?: string
          resposta?: string
          score?: number
          updated_at?: string
          usos?: number
        }
        Relationships: []
      }
      objecao_sugestoes_log: {
        Row: {
          catalogo_ids: string[]
          criado_em: string
          id: string
          instancia_id: string
          mensagem_id: string
          objecao_chave: string
          resultado: string
          sugestoes: NonNullable<Json>
          telefone: string
          updated_at: string
          usada_idx: number | null
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          catalogo_ids?: string[]
          criado_em?: string
          id?: string
          instancia_id: string
          mensagem_id: string
          objecao_chave: string
          resultado?: string
          sugestoes?: NonNullable<Json>
          telefone: string
          updated_at?: string
          usada_idx?: number | null
          usuario_id?: string | null
        }
        Update: {
          catalogo_ids?: string[]
          criado_em?: string
          id?: string
          instancia_id?: string
          mensagem_id?: string
          objecao_chave?: string
          resultado?: string
          sugestoes?: NonNullable<Json>
          telefone?: string
          updated_at?: string
          usada_idx?: number | null
          usuario_id?: string | null
        }
        Relationships: []
      }
      pagamentos: {
        Row: {
          acordo_id: string
          comissao_parcela: number
          criado_em: string
          data_paga: string | null
          data_prevista: string
          id: string
          numero_parcela: number
          status: string
          ume_payment_id: string | null
          valor_parcela: number
        }
        ComputedFields: never
        Insert: {
          acordo_id: string
          comissao_parcela: number
          criado_em?: string
          data_paga?: string | null
          data_prevista: string
          id?: string
          numero_parcela: number
          status?: string
          ume_payment_id?: string | null
          valor_parcela: number
        }
        Update: {
          acordo_id?: string
          comissao_parcela?: number
          criado_em?: string
          data_paga?: string | null
          data_prevista?: string
          id?: string
          numero_parcela?: number
          status?: string
          ume_payment_id?: string | null
          valor_parcela?: number
        }
        Relationships: [
          {
            foreignKeyName: "pagamentos_acordo_id_fkey"
            columns: ["acordo_id"]
            isOneToOne: false
            referencedRelation: "acordos"
            referencedColumns: ["id"]
          },
        ]
      }
      parcelas_devedor: {
        Row: {
          acordo_id: string
          criado_em: string
          data_pagamento: string | null
          data_vencimento: string
          id: string
          numero_parcela: number
          observacao: string | null
          pago: boolean
          valor: number
        }
        ComputedFields: never
        Insert: {
          acordo_id: string
          criado_em?: string
          data_pagamento?: string | null
          data_vencimento: string
          id?: string
          numero_parcela: number
          observacao?: string | null
          pago?: boolean
          valor: number
        }
        Update: {
          acordo_id?: string
          criado_em?: string
          data_pagamento?: string | null
          data_vencimento?: string
          id?: string
          numero_parcela?: number
          observacao?: string | null
          pago?: boolean
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "parcelas_devedor_acordo_id_fkey"
            columns: ["acordo_id"]
            isOneToOne: false
            referencedRelation: "acordos_devedor"
            referencedColumns: ["id"]
          },
        ]
      }
      pix_links: {
        Row: {
          codigo: string
          criado_em: string
          expira_em: string
          id: string
          instancia_id: string | null
          telefone: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          codigo: string
          criado_em?: string
          expira_em?: string
          id: string
          instancia_id?: string | null
          telefone?: string | null
          user_id?: string | null
        }
        Update: {
          codigo?: string
          criado_em?: string
          expira_em?: string
          id?: string
          instancia_id?: string | null
          telefone?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      ponto_ajuste_solicitacoes: {
        Row: {
          aprovado_por: string | null
          created_at: string
          data: string
          horario_solicitado: string
          id: string
          motivo: string
          respondido_em: string | null
          status: Database["public"]["Enums"]["ponto_ajuste_status"]
          tipo: Database["public"]["Enums"]["ponto_tipo"]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          aprovado_por?: string | null
          created_at?: string
          data: string
          horario_solicitado: string
          id?: string
          motivo: string
          respondido_em?: string | null
          status?: Database["public"]["Enums"]["ponto_ajuste_status"]
          tipo: Database["public"]["Enums"]["ponto_tipo"]
          updated_at?: string
          user_id: string
        }
        Update: {
          aprovado_por?: string | null
          created_at?: string
          data?: string
          horario_solicitado?: string
          id?: string
          motivo?: string
          respondido_em?: string | null
          status?: Database["public"]["Enums"]["ponto_ajuste_status"]
          tipo?: Database["public"]["Enums"]["ponto_tipo"]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      ponto_ips_autorizados: {
        Row: {
          ativo: boolean
          cidr: string
          created_at: string
          criado_por: string | null
          descricao: string | null
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          cidr: string
          created_at?: string
          criado_por?: string | null
          descricao?: string | null
          id?: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          cidr?: string
          created_at?: string
          criado_por?: string | null
          descricao?: string | null
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      ponto_jornada_config: {
        Row: {
          created_at: string
          dias_semana: number[]
          entrada_prevista: string
          minutos_almoco: number
          ponto_obrigatorio: boolean
          saida_prevista: string
          tolerancia_min: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          dias_semana?: number[]
          entrada_prevista?: string
          minutos_almoco?: number
          ponto_obrigatorio?: boolean
          saida_prevista?: string
          tolerancia_min?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          dias_semana?: number[]
          entrada_prevista?: string
          minutos_almoco?: number
          ponto_obrigatorio?: boolean
          saida_prevista?: string
          tolerancia_min?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      ponto_registros: {
        Row: {
          ajustado_por: string | null
          created_at: string
          data: string
          device_id: string | null
          id: string
          ip: string | null
          observacao: string | null
          origem: string
          registrado_em: string
          tipo: Database["public"]["Enums"]["ponto_tipo"]
          updated_at: string
          user_agent: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          ajustado_por?: string | null
          created_at?: string
          data: string
          device_id?: string | null
          id?: string
          ip?: string | null
          observacao?: string | null
          origem?: string
          registrado_em?: string
          tipo: Database["public"]["Enums"]["ponto_tipo"]
          updated_at?: string
          user_agent?: string | null
          user_id: string
        }
        Update: {
          ajustado_por?: string | null
          created_at?: string
          data?: string
          device_id?: string | null
          id?: string
          ip?: string | null
          observacao?: string | null
          origem?: string
          registrado_em?: string
          tipo?: Database["public"]["Enums"]["ponto_tipo"]
          updated_at?: string
          user_agent?: string | null
          user_id?: string
        }
        Relationships: []
      }
      portal_consulta_limites: {
        Row: {
          chave: string
          inicio: string
          quantidade: number
        }
        ComputedFields: never
        Insert: {
          chave: string
          inicio?: string
          quantidade?: number
        }
        Update: {
          chave?: string
          inicio?: string
          quantidade?: number
        }
        Relationships: []
      }
      portal_dominios: {
        Row: {
          ativo: boolean
          created_at: string
          criado_por: string | null
          email: string
          hostname: string
          id: string
          meta_txt_verify: string | null
          meta_verification: string | null
          noindex: boolean
          responsavel_nome: string | null
          telefone: string
          telefone_display: string
          txt_verify: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          criado_por?: string | null
          email: string
          hostname: string
          id?: string
          meta_txt_verify?: string | null
          meta_verification?: string | null
          noindex?: boolean
          responsavel_nome?: string | null
          telefone: string
          telefone_display: string
          txt_verify?: string | null
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          criado_por?: string | null
          email?: string
          hostname?: string
          id?: string
          meta_txt_verify?: string | null
          meta_verification?: string | null
          noindex?: boolean
          responsavel_nome?: string | null
          telefone?: string
          telefone_display?: string
          txt_verify?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      portal_odres_cpfs: {
        Row: {
          cpf: string
          lista_id: string
        }
        ComputedFields: never
        Insert: {
          cpf: string
          lista_id: string
        }
        Update: {
          cpf?: string
          lista_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "portal_odres_cpfs_lista_id_fkey"
            columns: ["lista_id"]
            isOneToOne: false
            referencedRelation: "portal_odres_listas"
            referencedColumns: ["id"]
          },
        ]
      }
      portal_odres_listas: {
        Row: {
          ativo: boolean
          criado_em: string
          criado_por: string
          id: string
          nome_arquivo: string
          publicado_em: string | null
          tenant_id: string
          total_esperado: number
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          criado_em?: string
          criado_por: string
          id?: string
          nome_arquivo: string
          publicado_em?: string | null
          tenant_id: string
          total_esperado: number
        }
        Update: {
          ativo?: boolean
          criado_em?: string
          criado_por?: string
          id?: string
          nome_arquivo?: string
          publicado_em?: string | null
          tenant_id?: string
          total_esperado?: number
        }
        Relationships: []
      }
      premios_semanais: {
        Row: {
          atingido_em: string
          atualizado_em: string
          criado_em: string
          id: string
          mes_ano: string
          pago_em: string | null
          semana: number
          status: string
          user_id: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          atingido_em?: string
          atualizado_em?: string
          criado_em?: string
          id?: string
          mes_ano: string
          pago_em?: string | null
          semana: number
          status?: string
          user_id: string
          valor?: number
        }
        Update: {
          atingido_em?: string
          atualizado_em?: string
          criado_em?: string
          id?: string
          mes_ano?: string
          pago_em?: string | null
          semana?: number
          status?: string
          user_id?: string
          valor?: number
        }
        Relationships: []
      }
      profiles: {
        Row: {
          ativo: boolean
          atualizado_em: string
          criado_em: string
          data_admissao: string | null
          email: string
          id: string
          nome: string
          sidebar_order: Json | null
          whatsapp_lembrete_instance_token: string | null
          whatsapp_lembrete_server_url: string | null
          whatsapp_lembretes_habilitado: boolean
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          atualizado_em?: string
          criado_em?: string
          data_admissao?: string | null
          email: string
          id: string
          nome: string
          sidebar_order?: Json | null
          whatsapp_lembrete_instance_token?: string | null
          whatsapp_lembrete_server_url?: string | null
          whatsapp_lembretes_habilitado?: boolean
        }
        Update: {
          ativo?: boolean
          atualizado_em?: string
          criado_em?: string
          data_admissao?: string | null
          email?: string
          id?: string
          nome?: string
          sidebar_order?: Json | null
          whatsapp_lembrete_instance_token?: string | null
          whatsapp_lembrete_server_url?: string | null
          whatsapp_lembretes_habilitado?: boolean
        }
        Relationships: []
      }
      prospeccao_b2b_leads: {
        Row: {
          apollo_person_id: string
          cargo: string | null
          cidade: string | null
          created_at: string
          email: string | null
          email_status: string | null
          empresa: string | null
          empresa_dominio: string | null
          id: string
          linkedin_url: string | null
          nome: string | null
          observacoes: string | null
          owner_id: string
          revelado: boolean
          segmento: string | null
          sobrenome: string | null
          status: string
          telefone: string | null
          ultimo_contato_em: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          apollo_person_id: string
          cargo?: string | null
          cidade?: string | null
          created_at?: string
          email?: string | null
          email_status?: string | null
          empresa?: string | null
          empresa_dominio?: string | null
          id?: string
          linkedin_url?: string | null
          nome?: string | null
          observacoes?: string | null
          owner_id: string
          revelado?: boolean
          segmento?: string | null
          sobrenome?: string | null
          status?: string
          telefone?: string | null
          ultimo_contato_em?: string | null
          updated_at?: string
        }
        Update: {
          apollo_person_id?: string
          cargo?: string | null
          cidade?: string | null
          created_at?: string
          email?: string | null
          email_status?: string | null
          empresa?: string | null
          empresa_dominio?: string | null
          id?: string
          linkedin_url?: string | null
          nome?: string | null
          observacoes?: string | null
          owner_id?: string
          revelado?: boolean
          segmento?: string | null
          sobrenome?: string | null
          status?: string
          telefone?: string | null
          ultimo_contato_em?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      receitas_empresa: {
        Row: {
          categoria: string
          criado_em: string
          data_referencia: string
          descricao: string | null
          id: string
          recorrente: boolean
          user_id: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          categoria: string
          criado_em?: string
          data_referencia: string
          descricao?: string | null
          id?: string
          recorrente?: boolean
          user_id: string
          valor?: number
        }
        Update: {
          categoria?: string
          criado_em?: string
          data_referencia?: string
          descricao?: string | null
          id?: string
          recorrente?: boolean
          user_id?: string
          valor?: number
        }
        Relationships: []
      }
      relatorio_acionamentos: {
        Row: {
          acordos_valor: number
          alo: number
          alo_auto: number
          alo_manual: boolean
          atualizado_em: string
          atualizado_por: string | null
          cpc: number
          cpc_auto: number
          cpc_ligacao_auto: number
          cpc_manual: boolean
          cpc_portal_auto: number
          cpc_whatsapp_auto: number
          cpca: number
          cpca_auto: number
          cpca_manual: boolean
          criado_em: string
          data: string
          hora: string
          id: string
          ligacoes_auto: number
          sync_em: string | null
          tentativas: number
          tentativas_auto: number
          tentativas_manual: boolean
          whatsapp: number
          whatsapp_auto: number
          whatsapp_manual: boolean
        }
        ComputedFields: never
        Insert: {
          acordos_valor?: number
          alo?: number
          alo_auto?: number
          alo_manual?: boolean
          atualizado_em?: string
          atualizado_por?: string | null
          cpc?: number
          cpc_auto?: number
          cpc_ligacao_auto?: number
          cpc_manual?: boolean
          cpc_portal_auto?: number
          cpc_whatsapp_auto?: number
          cpca?: number
          cpca_auto?: number
          cpca_manual?: boolean
          criado_em?: string
          data: string
          hora: string
          id?: string
          ligacoes_auto?: number
          sync_em?: string | null
          tentativas?: number
          tentativas_auto?: number
          tentativas_manual?: boolean
          whatsapp?: number
          whatsapp_auto?: number
          whatsapp_manual?: boolean
        }
        Update: {
          acordos_valor?: number
          alo?: number
          alo_auto?: number
          alo_manual?: boolean
          atualizado_em?: string
          atualizado_por?: string | null
          cpc?: number
          cpc_auto?: number
          cpc_ligacao_auto?: number
          cpc_manual?: boolean
          cpc_portal_auto?: number
          cpc_whatsapp_auto?: number
          cpca?: number
          cpca_auto?: number
          cpca_manual?: boolean
          criado_em?: string
          data?: string
          hora?: string
          id?: string
          ligacoes_auto?: number
          sync_em?: string | null
          tentativas?: number
          tentativas_auto?: number
          tentativas_manual?: boolean
          whatsapp?: number
          whatsapp_auto?: number
          whatsapp_manual?: boolean
        }
        Relationships: []
      }
      relatorio_acionamentos_log: {
        Row: {
          acao: string
          created_at: string
          data: string
          hora: string | null
          id: string
          usuario_id: string | null
          valor_anterior: number | null
          valor_novo: number | null
        }
        ComputedFields: never
        Insert: {
          acao: string
          created_at?: string
          data: string
          hora?: string | null
          id?: string
          usuario_id?: string | null
          valor_anterior?: number | null
          valor_novo?: number | null
        }
        Update: {
          acao?: string
          created_at?: string
          data?: string
          hora?: string | null
          id?: string
          usuario_id?: string | null
          valor_anterior?: number | null
          valor_novo?: number | null
        }
        Relationships: []
      }
      relatorio_acionamentos_meta: {
        Row: {
          atualizado_em: string
          atualizado_por: string | null
          data: string
          meta_valor: number
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          atualizado_por?: string | null
          data: string
          meta_valor?: number
        }
        Update: {
          atualizado_em?: string
          atualizado_por?: string | null
          data?: string
          meta_valor?: number
        }
        Relationships: []
      }
      relatorio_destinos: {
        Row: {
          ativo: boolean
          criado_em: string
          id: string
          instancia_id: string | null
          jid: string
          nome: string | null
          tipo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          criado_em?: string
          id?: string
          instancia_id?: string | null
          jid: string
          nome?: string | null
          tipo?: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          criado_em?: string
          id?: string
          instancia_id?: string | null
          jid?: string
          nome?: string | null
          tipo?: string
          updated_at?: string
        }
        Relationships: []
      }
      relatorio_diario_config: {
        Row: {
          ativo: boolean
          atualizado_em: string
          criado_em: string
          id: string
          instancia_id: string
          telefone_destino: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          atualizado_em?: string
          criado_em?: string
          id?: string
          instancia_id: string
          telefone_destino: string
        }
        Update: {
          ativo?: boolean
          atualizado_em?: string
          criado_em?: string
          id?: string
          instancia_id?: string
          telefone_destino?: string
        }
        Relationships: [
          {
            foreignKeyName: "relatorio_diario_config_instancia_id_fkey"
            columns: ["instancia_id"]
            isOneToOne: false
            referencedRelation: "user_whatsapp_instances"
            referencedColumns: ["id"]
          },
        ]
      }
      relatorios_diarios_enviados: {
        Row: {
          atualizado_em: string
          conteudo: string | null
          criado_em: string
          data: string
          enviado_em: string | null
          erro: string | null
          id: string
          instancia_utilizada_id: string | null
          instancia_utilizada_nome: string | null
          status: string
          tentativas: number
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          conteudo?: string | null
          criado_em?: string
          data: string
          enviado_em?: string | null
          erro?: string | null
          id?: string
          instancia_utilizada_id?: string | null
          instancia_utilizada_nome?: string | null
          status?: string
          tentativas?: number
        }
        Update: {
          atualizado_em?: string
          conteudo?: string | null
          criado_em?: string
          data?: string
          enviado_em?: string | null
          erro?: string | null
          id?: string
          instancia_utilizada_id?: string | null
          instancia_utilizada_nome?: string | null
          status?: string
          tentativas?: number
        }
        Relationships: []
      }
      retornos: {
        Row: {
          atualizado_em: string
          cliente_cpf: string
          cliente_nome: string
          cliente_telefone: string
          criado_em: string
          data_primeiro_pagamento: string | null
          data_retorno: string
          id: string
          meta_contato_id: string | null
          numero_parcelas: number | null
          observacao: string | null
          status: string
          user_id: string
          valor_demais_parcelas: number | null
          valor_primeira_parcela: number | null
          valor_total: number | null
          whatsapp_enviado_em: string | null
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          cliente_cpf: string
          cliente_nome: string
          cliente_telefone: string
          criado_em?: string
          data_primeiro_pagamento?: string | null
          data_retorno: string
          id?: string
          meta_contato_id?: string | null
          numero_parcelas?: number | null
          observacao?: string | null
          status?: string
          user_id: string
          valor_demais_parcelas?: number | null
          valor_primeira_parcela?: number | null
          valor_total?: number | null
          whatsapp_enviado_em?: string | null
        }
        Update: {
          atualizado_em?: string
          cliente_cpf?: string
          cliente_nome?: string
          cliente_telefone?: string
          criado_em?: string
          data_primeiro_pagamento?: string | null
          data_retorno?: string
          id?: string
          meta_contato_id?: string | null
          numero_parcelas?: number | null
          observacao?: string | null
          status?: string
          user_id?: string
          valor_demais_parcelas?: number | null
          valor_primeira_parcela?: number | null
          valor_total?: number | null
          whatsapp_enviado_em?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "retornos_meta_contato_id_fkey"
            columns: ["meta_contato_id"]
            isOneToOne: false
            referencedRelation: "meta_whatsapp_contatos"
            referencedColumns: ["id"]
          },
        ]
      }
      sftp_ume_arquivos: {
        Row: {
          aplicadas: number
          assinatura: string
          casadas: number
          criado_em: string
          criado_por: string | null
          data_lote: string | null
          id: string
          nome_arquivo: string
          origem: string
          status: string
          total_baixas: number
          total_linhas: number
        }
        ComputedFields: never
        Insert: {
          aplicadas?: number
          assinatura: string
          casadas?: number
          criado_em?: string
          criado_por?: string | null
          data_lote?: string | null
          id?: string
          nome_arquivo: string
          origem?: string
          status?: string
          total_baixas?: number
          total_linhas?: number
        }
        Update: {
          aplicadas?: number
          assinatura?: string
          casadas?: number
          criado_em?: string
          criado_por?: string | null
          data_lote?: string | null
          id?: string
          nome_arquivo?: string
          origem?: string
          status?: string
          total_baixas?: number
          total_linhas?: number
        }
        Relationships: []
      }
      sftp_ume_auto_progresso: {
        Row: {
          arquivo: string
          atualizado_em: string
          baixas: NonNullable<Json>
          carteira: string | null
          clientes: number
          data_lote: string | null
          erro: string | null
          modificado: number
          parcelas: number
          pasta: string
          posicao: number
          status: string
          tamanho: number
          total_linhas: number
        }
        ComputedFields: never
        Insert: {
          arquivo: string
          atualizado_em?: string
          baixas?: NonNullable<Json>
          carteira?: string | null
          clientes?: number
          data_lote?: string | null
          erro?: string | null
          modificado: number
          parcelas?: number
          pasta: string
          posicao?: number
          status?: string
          tamanho: number
          total_linhas?: number
        }
        Update: {
          arquivo?: string
          atualizado_em?: string
          baixas?: NonNullable<Json>
          carteira?: string | null
          clientes?: number
          data_lote?: string | null
          erro?: string | null
          modificado?: number
          parcelas?: number
          pasta?: string
          posicao?: number
          status?: string
          tamanho?: number
          total_linhas?: number
        }
        Relationships: []
      }
      sftp_ume_baixas: {
        Row: {
          acordo_id: string | null
          aplicado_em: string | null
          arquivo_id: string
          contrato: string | null
          cpf: string
          criado_em: string
          data_pagamento: string | null
          id: string
          pagamento_id: string | null
          parcela_ref: string | null
          status: string
          tipo: string
          valor: number | null
          valor_pago: number | null
          vencimento: string | null
        }
        ComputedFields: never
        Insert: {
          acordo_id?: string | null
          aplicado_em?: string | null
          arquivo_id: string
          contrato?: string | null
          cpf: string
          criado_em?: string
          data_pagamento?: string | null
          id?: string
          pagamento_id?: string | null
          parcela_ref?: string | null
          status?: string
          tipo: string
          valor?: number | null
          valor_pago?: number | null
          vencimento?: string | null
        }
        Update: {
          acordo_id?: string | null
          aplicado_em?: string | null
          arquivo_id?: string
          contrato?: string | null
          cpf?: string
          criado_em?: string
          data_pagamento?: string | null
          id?: string
          pagamento_id?: string | null
          parcela_ref?: string | null
          status?: string
          tipo?: string
          valor?: number | null
          valor_pago?: number | null
          vencimento?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sftp_ume_baixas_arquivo_id_fkey"
            columns: ["arquivo_id"]
            isOneToOne: false
            referencedRelation: "sftp_ume_arquivos"
            referencedColumns: ["id"]
          },
        ]
      }
      sftp_ume_config: {
        Row: {
          atualizado_em: string
          atualizado_por: string | null
          id: boolean
          private_key: string
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          atualizado_por?: string | null
          id?: boolean
          private_key: string
        }
        Update: {
          atualizado_em?: string
          atualizado_por?: string | null
          id?: boolean
          private_key?: string
        }
        Relationships: []
      }
      sites_gerados: {
        Row: {
          abertura: string | null
          atualizado_em: string
          bairro: string | null
          cep: string | null
          cidade: string | null
          cnae: string | null
          cnpj: string
          criado_em: string
          criado_por: string
          email: string | null
          endereco: string | null
          foto_url: string | null
          id: string
          meta_verification: string | null
          nome_site: string | null
          publicado_em: string | null
          razao_social: string
          sobre: string | null
          status: string
          telefone: string | null
          uf: string | null
          url: string | null
          worker_name: string | null
        }
        ComputedFields: never
        Insert: {
          abertura?: string | null
          atualizado_em?: string
          bairro?: string | null
          cep?: string | null
          cidade?: string | null
          cnae?: string | null
          cnpj: string
          criado_em?: string
          criado_por?: string
          email?: string | null
          endereco?: string | null
          foto_url?: string | null
          id?: string
          meta_verification?: string | null
          nome_site?: string | null
          publicado_em?: string | null
          razao_social: string
          sobre?: string | null
          status?: string
          telefone?: string | null
          uf?: string | null
          url?: string | null
          worker_name?: string | null
        }
        Update: {
          abertura?: string | null
          atualizado_em?: string
          bairro?: string | null
          cep?: string | null
          cidade?: string | null
          cnae?: string | null
          cnpj?: string
          criado_em?: string
          criado_por?: string
          email?: string | null
          endereco?: string | null
          foto_url?: string | null
          id?: string
          meta_verification?: string | null
          nome_site?: string | null
          publicado_em?: string | null
          razao_social?: string
          sobre?: string | null
          status?: string
          telefone?: string | null
          uf?: string | null
          url?: string | null
          worker_name?: string | null
        }
        Relationships: []
      }
      solicitacoes_planilha: {
        Row: {
          atualizado_em: string
          credores: string[]
          criado_em: string
          faixas_atraso: string[]
          id: string
          observacao: string | null
          qtd_clientes: number | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          credores?: string[]
          criado_em?: string
          faixas_atraso?: string[]
          id?: string
          observacao?: string | null
          qtd_clientes?: number | null
          status?: string
          user_id: string
        }
        Update: {
          atualizado_em?: string
          credores?: string[]
          criado_em?: string
          faixas_atraso?: string[]
          id?: string
          observacao?: string | null
          qtd_clientes?: number | null
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      system_config: {
        Row: {
          key: string
          updated_at: string
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          key: string
          updated_at?: string
          value: NonNullable<Json>
        }
        Update: {
          key?: string
          updated_at?: string
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      system_settings: {
        Row: {
          key: string
          updated_at: string
          updated_by: string | null
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          key: string
          updated_at?: string
          updated_by?: string | null
          value?: NonNullable<Json>
        }
        Update: {
          key?: string
          updated_at?: string
          updated_by?: string | null
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      team_members: {
        Row: {
          criado_em: string
          funcionario_id: string
          gestor_id: string
          id: string
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          funcionario_id: string
          gestor_id: string
          id?: string
        }
        Update: {
          criado_em?: string
          funcionario_id?: string
          gestor_id?: string
          id?: string
        }
        Relationships: []
      }
      telefonia_3c_vinculos: {
        Row: {
          agente_id: number
          agente_nome: string
          atualizado_em: string
          ramal: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          agente_id: number
          agente_nome: string
          atualizado_em?: string
          ramal: number
          user_id: string
        }
        Update: {
          agente_id?: number
          agente_nome?: string
          atualizado_em?: string
          ramal?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "telefonia_3c_vinculos_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      template_favoritos: {
        Row: {
          criado_em: string
          id: string
          template_idioma: string
          template_nome: string
          template_tipo: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          id?: string
          template_idioma?: string
          template_nome: string
          template_tipo: string
          user_id: string
        }
        Update: {
          criado_em?: string
          id?: string
          template_idioma?: string
          template_nome?: string
          template_tipo?: string
          user_id?: string
        }
        Relationships: []
      }
      tenant_members: {
        Row: {
          criado_em: string
          role_tenant: string
          tenant_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          role_tenant?: string
          tenant_id: string
          user_id: string
        }
        Update: {
          criado_em?: string
          role_tenant?: string
          tenant_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tenant_members_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      tenants: {
        Row: {
          ativo: boolean
          criado_em: string
          id: string
          nome: string
          slug: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          criado_em?: string
          id?: string
          nome: string
          slug: string
        }
        Update: {
          ativo?: boolean
          criado_em?: string
          id?: string
          nome?: string
          slug?: string
        }
        Relationships: []
      }
      tresc_config: {
        Row: {
          ativo: boolean
          atualizado_em: string
          base_url: string
          campanhas: NonNullable<Json>
          criado_em: string
          id: string
          ultimo_sync: string | null
          ultimo_webhook_em: string | null
          ultimo_webhook_tipo: string | null
          webhook_key: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          atualizado_em?: string
          base_url?: string
          campanhas?: NonNullable<Json>
          criado_em?: string
          id?: string
          ultimo_sync?: string | null
          ultimo_webhook_em?: string | null
          ultimo_webhook_tipo?: string | null
          webhook_key?: string
        }
        Update: {
          ativo?: boolean
          atualizado_em?: string
          base_url?: string
          campanhas?: NonNullable<Json>
          criado_em?: string
          id?: string
          ultimo_sync?: string | null
          ultimo_webhook_em?: string | null
          ultimo_webhook_tipo?: string | null
          webhook_key?: string
        }
        Relationships: []
      }
      tresc_ligacoes: {
        Row: {
          agente: string | null
          atendida: boolean
          call_date: string | null
          call_id: string
          campanha: string | null
          campanha_id: number | null
          criado_em: string
          data: string
          hora: string
          modo: string | null
          payload_debug: Json | null
          qualificacao_id: number | null
          qualificacao_nome: string | null
          status_id: number | null
          status_texto: string | null
          telefone: string | null
          telefone_sufixo: string | null
        }
        ComputedFields: never
        Insert: {
          agente?: string | null
          atendida?: boolean
          call_date?: string | null
          call_id: string
          campanha?: string | null
          campanha_id?: number | null
          criado_em?: string
          data: string
          hora: string
          modo?: string | null
          payload_debug?: Json | null
          qualificacao_id?: number | null
          qualificacao_nome?: string | null
          status_id?: number | null
          status_texto?: string | null
          telefone?: string | null
          telefone_sufixo?: string | null
        }
        Update: {
          agente?: string | null
          atendida?: boolean
          call_date?: string | null
          call_id?: string
          campanha?: string | null
          campanha_id?: number | null
          criado_em?: string
          data?: string
          hora?: string
          modo?: string | null
          payload_debug?: Json | null
          qualificacao_id?: number | null
          qualificacao_nome?: string | null
          status_id?: number | null
          status_texto?: string | null
          telefone?: string | null
          telefone_sufixo?: string | null
        }
        Relationships: []
      }
      tresc_qualificacoes: {
        Row: {
          atualizado_em: string
          classificacao: string
          cor: string | null
          criado_em: string
          id: string
          nome: string
          qualificacao_id: number
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          classificacao?: string
          cor?: string | null
          criado_em?: string
          id?: string
          nome: string
          qualificacao_id: number
        }
        Update: {
          atualizado_em?: string
          classificacao?: string
          cor?: string | null
          criado_em?: string
          id?: string
          nome?: string
          qualificacao_id?: number
        }
        Relationships: []
      }
      ume_acordo_api_log: {
        Row: {
          acao: string
          ambiente: string
          borrower_id: string
          conversa_id: string | null
          cpf: string
          criado_em: string
          desconto: number
          id: string
          installment_ids: string[]
          juros: number
          parcelas: number
          primeiro_vencimento: string
          resposta: Json | null
          sucesso: boolean
          user_id: string
        }
        ComputedFields: never
        Insert: {
          acao: string
          ambiente: string
          borrower_id: string
          conversa_id?: string | null
          cpf: string
          criado_em?: string
          desconto: number
          id?: string
          installment_ids: string[]
          juros?: number
          parcelas: number
          primeiro_vencimento: string
          resposta?: Json | null
          sucesso: boolean
          user_id: string
        }
        Update: {
          acao?: string
          ambiente?: string
          borrower_id?: string
          conversa_id?: string | null
          cpf?: string
          criado_em?: string
          desconto?: number
          id?: string
          installment_ids?: string[]
          juros?: number
          parcelas?: number
          primeiro_vencimento?: string
          resposta?: Json | null
          sucesso?: boolean
          user_id?: string
        }
        Relationships: []
      }
      ume_acordo_jobs: {
        Row: {
          conversa_id: string | null
          cpf: string
          created_at: string
          erro: string | null
          id: string
          operador_slug: string | null
          payload: NonNullable<Json>
          resultado: Json | null
          screenshot_url: string | null
          simulacao: Json | null
          status: string
          telefone: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          conversa_id?: string | null
          cpf: string
          created_at?: string
          erro?: string | null
          id?: string
          operador_slug?: string | null
          payload?: NonNullable<Json>
          resultado?: Json | null
          screenshot_url?: string | null
          simulacao?: Json | null
          status?: string
          telefone?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          conversa_id?: string | null
          cpf?: string
          created_at?: string
          erro?: string | null
          id?: string
          operador_slug?: string | null
          payload?: NonNullable<Json>
          resultado?: Json | null
          screenshot_url?: string | null
          simulacao?: Json | null
          status?: string
          telefone?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      ume_backoffice_config: {
        Row: {
          ativo: boolean
          created_at: string
          criado_por: string | null
          id: string
          server_url: string
          token: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          criado_por?: string | null
          id?: string
          server_url?: string
          token?: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          criado_por?: string | null
          id?: string
          server_url?: string
          token?: string
          updated_at?: string
        }
        Relationships: []
      }
      ume_boleto_log: {
        Row: {
          ambiente: string
          borrower_id: string
          cpf: string
          criado_em: string
          id: string
          invoice_id: string | null
          invoice_url: string | null
          origem: string
          ume_username: string | null
          user_id: string | null
          valor: number | null
          vencimento: string
        }
        ComputedFields: never
        Insert: {
          ambiente?: string
          borrower_id: string
          cpf: string
          criado_em?: string
          id?: string
          invoice_id?: string | null
          invoice_url?: string | null
          origem?: string
          ume_username?: string | null
          user_id?: string | null
          valor?: number | null
          vencimento: string
        }
        Update: {
          ambiente?: string
          borrower_id?: string
          cpf?: string
          criado_em?: string
          id?: string
          invoice_id?: string | null
          invoice_url?: string | null
          origem?: string
          ume_username?: string | null
          user_id?: string | null
          valor?: number | null
          vencimento?: string
        }
        Relationships: []
      }
      ume_carteira_clientes: {
        Row: {
          atualizado_em: string
          borrower_id: string
          carteira: string
          cpf: string
          data_lote: string
          nome: string | null
          primeiro_lote: string | null
          telefone: string | null
          telefones: string[] | null
          telefones_lote: string | null
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          borrower_id: string
          carteira: string
          cpf: string
          data_lote: string
          nome?: string | null
          primeiro_lote?: string | null
          telefone?: string | null
          telefones?: string[] | null
          telefones_lote?: string | null
        }
        Update: {
          atualizado_em?: string
          borrower_id?: string
          carteira?: string
          cpf?: string
          data_lote?: string
          nome?: string | null
          primeiro_lote?: string | null
          telefone?: string | null
          telefones?: string[] | null
          telefones_lote?: string | null
        }
        Relationships: []
      }
      ume_carteira_parcelas: {
        Row: {
          borrower_id: string
          carteira: string
          contrato: string | null
          cpf: string
          data_lote: string
          installment_id: string
          valor: number | null
          vencimento: string | null
        }
        ComputedFields: never
        Insert: {
          borrower_id: string
          carteira: string
          contrato?: string | null
          cpf: string
          data_lote: string
          installment_id: string
          valor?: number | null
          vencimento?: string | null
        }
        Update: {
          borrower_id?: string
          carteira?: string
          contrato?: string | null
          cpf?: string
          data_lote?: string
          installment_id?: string
          valor?: number | null
          vencimento?: string | null
        }
        Relationships: []
      }
      ume_config_global: {
        Row: {
          atualizado_em: string
          id: boolean
          login_individual_obrigatorio: boolean
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          id?: boolean
          login_individual_obrigatorio?: boolean
        }
        Update: {
          atualizado_em?: string
          id?: boolean
          login_individual_obrigatorio?: boolean
        }
        Relationships: []
      }
      ume_consultas_cache: {
        Row: {
          atualizado_em: string
          cpf: string
          encontrado: boolean
          payload: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          cpf: string
          encontrado?: boolean
          payload: NonNullable<Json>
        }
        Update: {
          atualizado_em?: string
          cpf?: string
          encontrado?: boolean
          payload?: NonNullable<Json>
        }
        Relationships: []
      }
      ume_lote_itens: {
        Row: {
          cpf: string
          created_at: string
          dias_atraso: number | null
          erro: string | null
          fase: string | null
          id: string
          limite_total: number | null
          lote_id: string
          nome: string | null
          status: string
          telefone: string | null
          tentativas: number
          updated_at: string
          valor_com_juros: number | null
          valor_sem_juros: number | null
        }
        ComputedFields: never
        Insert: {
          cpf: string
          created_at?: string
          dias_atraso?: number | null
          erro?: string | null
          fase?: string | null
          id?: string
          limite_total?: number | null
          lote_id: string
          nome?: string | null
          status?: string
          telefone?: string | null
          tentativas?: number
          updated_at?: string
          valor_com_juros?: number | null
          valor_sem_juros?: number | null
        }
        Update: {
          cpf?: string
          created_at?: string
          dias_atraso?: number | null
          erro?: string | null
          fase?: string | null
          id?: string
          limite_total?: number | null
          lote_id?: string
          nome?: string | null
          status?: string
          telefone?: string | null
          tentativas?: number
          updated_at?: string
          valor_com_juros?: number | null
          valor_sem_juros?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "ume_lote_itens_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "ume_lotes"
            referencedColumns: ["id"]
          },
        ]
      }
      ume_lotes: {
        Row: {
          created_at: string
          criado_por: string | null
          encontrados: number
          erro: string | null
          erros: number
          forcar: boolean
          id: string
          nao_localizados: number
          nome_arquivo: string
          processados: number
          status: string
          total: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          criado_por?: string | null
          encontrados?: number
          erro?: string | null
          erros?: number
          forcar?: boolean
          id?: string
          nao_localizados?: number
          nome_arquivo?: string
          processados?: number
          status?: string
          total?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          criado_por?: string | null
          encontrados?: number
          erro?: string | null
          erros?: number
          forcar?: boolean
          id?: string
          nao_localizados?: number
          nome_arquivo?: string
          processados?: number
          status?: string
          total?: number
          updated_at?: string
        }
        Relationships: []
      }
      ume_proposta_modelos: {
        Row: {
          atualizado_em: string
          credor: string
          opcoes: Json | null
          texto: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          credor?: string
          opcoes?: Json | null
          texto: string
          user_id: string
        }
        Update: {
          atualizado_em?: string
          credor?: string
          opcoes?: Json | null
          texto?: string
          user_id?: string
        }
        Relationships: []
      }
      ume_score_propensao: {
        Row: {
          atualizado_em: string
          cpf: string
          faixa: string | null
          score: number
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          cpf: string
          faixa?: string | null
          score: number
        }
        Update: {
          atualizado_em?: string
          cpf?: string
          faixa?: string | null
          score?: number
        }
        Relationships: []
      }
      ume_sessoes_usuario: {
        Row: {
          access_expira_em: string
          access_token: string
          ambiente: string
          atualizado_em: string
          criado_em: string
          refresh_expira_em: string | null
          refresh_token: string | null
          ume_username: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          access_expira_em: string
          access_token: string
          ambiente: string
          atualizado_em?: string
          criado_em?: string
          refresh_expira_em?: string | null
          refresh_token?: string | null
          ume_username: string
          user_id: string
        }
        Update: {
          access_expira_em?: string
          access_token?: string
          ambiente?: string
          atualizado_em?: string
          criado_em?: string
          refresh_expira_em?: string | null
          refresh_token?: string | null
          ume_username?: string
          user_id?: string
        }
        Relationships: []
      }
      ume_teto_parcelas_caixa: {
        Row: {
          atualizado_por: string | null
          caixa: string
          max_parcelas: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          atualizado_por?: string | null
          caixa: string
          max_parcelas?: number
          updated_at?: string
        }
        Update: {
          atualizado_por?: string | null
          caixa?: string
          max_parcelas?: number
          updated_at?: string
        }
        Relationships: []
      }
      usa_b2b_config: {
        Row: {
          ativo: boolean
          id: boolean
          limite_dia: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          id?: boolean
          limite_dia?: number
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          id?: boolean
          limite_dia?: number
          updated_at?: string
        }
        Relationships: []
      }
      usa_b2b_leads: {
        Row: {
          cidade: string | null
          created_at: string
          enviado_em: string | null
          id: string
          job_id: string | null
          nicho: string | null
          nome: string | null
          place_id: string | null
          telefone: string
        }
        ComputedFields: never
        Insert: {
          cidade?: string | null
          created_at?: string
          enviado_em?: string | null
          id?: string
          job_id?: string | null
          nicho?: string | null
          nome?: string | null
          place_id?: string | null
          telefone: string
        }
        Update: {
          cidade?: string | null
          created_at?: string
          enviado_em?: string | null
          id?: string
          job_id?: string | null
          nicho?: string | null
          nome?: string | null
          place_id?: string | null
          telefone?: string
        }
        Relationships: []
      }
      user_permissions: {
        Row: {
          abas_permitidas: string[]
          acordos_compartilhados: boolean
          atende_inbox_meta: boolean
          atualizado_em: string
          bate_ponto: boolean
          concedido_por: string | null
          credores: string[]
          criado_em: string
          equipe_ume: string
          id: string
          inbox_compartilhado: boolean
          meta_folder_padrao_id: string | null
          meus_sites: boolean
          notificar_acesso_whatsapp: boolean
          parceiro_meta: boolean
          permite_cpf_duplicado: boolean
          pode_excluir_acordos: boolean
          pode_marcar_pago_global: boolean
          recebe_consulta_cpf: boolean | null
          somente_extrator_sftp: boolean
          user_id: string
          ve_campanhas: boolean
          visivel_ranking: boolean
        }
        ComputedFields: never
        Insert: {
          abas_permitidas?: string[]
          acordos_compartilhados?: boolean
          atende_inbox_meta?: boolean
          atualizado_em?: string
          bate_ponto?: boolean
          concedido_por?: string | null
          credores?: string[]
          criado_em?: string
          equipe_ume?: string
          id?: string
          inbox_compartilhado?: boolean
          meta_folder_padrao_id?: string | null
          meus_sites?: boolean
          notificar_acesso_whatsapp?: boolean
          parceiro_meta?: boolean
          permite_cpf_duplicado?: boolean
          pode_excluir_acordos?: boolean
          pode_marcar_pago_global?: boolean
          recebe_consulta_cpf?: boolean | null
          somente_extrator_sftp?: boolean
          user_id: string
          ve_campanhas?: boolean
          visivel_ranking?: boolean
        }
        Update: {
          abas_permitidas?: string[]
          acordos_compartilhados?: boolean
          atende_inbox_meta?: boolean
          atualizado_em?: string
          bate_ponto?: boolean
          concedido_por?: string | null
          credores?: string[]
          criado_em?: string
          equipe_ume?: string
          id?: string
          inbox_compartilhado?: boolean
          meta_folder_padrao_id?: string | null
          meus_sites?: boolean
          notificar_acesso_whatsapp?: boolean
          parceiro_meta?: boolean
          permite_cpf_duplicado?: boolean
          pode_excluir_acordos?: boolean
          pode_marcar_pago_global?: boolean
          recebe_consulta_cpf?: boolean | null
          somente_extrator_sftp?: boolean
          user_id?: string
          ve_campanhas?: boolean
          visivel_ranking?: boolean
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          criado_em: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          criado_em?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      user_whatsapp_config: {
        Row: {
          atualizado_em: string | null
          criado_em: string | null
          id: string
          instance_token: string
          provider: string
          server_url: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string | null
          criado_em?: string | null
          id?: string
          instance_token: string
          provider?: string
          server_url: string
          user_id: string
        }
        Update: {
          atualizado_em?: string | null
          criado_em?: string | null
          id?: string
          instance_token?: string
          provider?: string
          server_url?: string
          user_id?: string
        }
        Relationships: []
      }
      user_whatsapp_instances: {
        Row: {
          apenas_lembretes: boolean
          ativo: boolean
          criado_em: string
          historico_inicial_importado_em: string | null
          ia_responde: boolean
          iago_desativado: boolean
          id: string
          inbox_meta_ativo: boolean
          instance_token: string
          nome: string | null
          ordem: number | null
          personalidade:
            | Database["public"]["Enums"]["personalidade_chip"]
            | null
          proxy_aplicado_em: string | null
          proxy_enabled: boolean
          proxy_host: string | null
          proxy_password: string | null
          proxy_port: number | null
          proxy_type: string
          proxy_ultimo_erro: string | null
          proxy_username: string | null
          robo: boolean
          server_url: string
          telefone: string | null
          tipo: string | null
          user_id: string
          webhook_configurado_em: string | null
          whatsapp_profile_address: string | null
          whatsapp_profile_description: string | null
          whatsapp_profile_email: string | null
          whatsapp_profile_name: string | null
          whatsapp_profile_photo_url: string | null
        }
        ComputedFields: never
        Insert: {
          apenas_lembretes?: boolean
          ativo?: boolean
          criado_em?: string
          historico_inicial_importado_em?: string | null
          ia_responde?: boolean
          iago_desativado?: boolean
          id?: string
          inbox_meta_ativo?: boolean
          instance_token: string
          nome?: string | null
          ordem?: number | null
          personalidade?:
            | Database["public"]["Enums"]["personalidade_chip"]
            | null
          proxy_aplicado_em?: string | null
          proxy_enabled?: boolean
          proxy_host?: string | null
          proxy_password?: string | null
          proxy_port?: number | null
          proxy_type?: string
          proxy_ultimo_erro?: string | null
          proxy_username?: string | null
          robo?: boolean
          server_url: string
          telefone?: string | null
          tipo?: string | null
          user_id: string
          webhook_configurado_em?: string | null
          whatsapp_profile_address?: string | null
          whatsapp_profile_description?: string | null
          whatsapp_profile_email?: string | null
          whatsapp_profile_name?: string | null
          whatsapp_profile_photo_url?: string | null
        }
        Update: {
          apenas_lembretes?: boolean
          ativo?: boolean
          criado_em?: string
          historico_inicial_importado_em?: string | null
          ia_responde?: boolean
          iago_desativado?: boolean
          id?: string
          inbox_meta_ativo?: boolean
          instance_token?: string
          nome?: string | null
          ordem?: number | null
          personalidade?:
            | Database["public"]["Enums"]["personalidade_chip"]
            | null
          proxy_aplicado_em?: string | null
          proxy_enabled?: boolean
          proxy_host?: string | null
          proxy_password?: string | null
          proxy_port?: number | null
          proxy_type?: string
          proxy_ultimo_erro?: string | null
          proxy_username?: string | null
          robo?: boolean
          server_url?: string
          telefone?: string | null
          tipo?: string | null
          user_id?: string
          webhook_configurado_em?: string | null
          whatsapp_profile_address?: string | null
          whatsapp_profile_description?: string | null
          whatsapp_profile_email?: string | null
          whatsapp_profile_name?: string | null
          whatsapp_profile_photo_url?: string | null
        }
        Relationships: []
      }
      video_afiliado_produtos: {
        Row: {
          ativo: boolean
          cliques: number
          comissao_pct: number | null
          created_at: string
          id: string
          link: string
          nome: string
          plataforma: string
          preco: number | null
          slug: string | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          cliques?: number
          comissao_pct?: number | null
          created_at?: string
          id?: string
          link: string
          nome: string
          plataforma?: string
          preco?: number | null
          slug?: string | null
        }
        Update: {
          ativo?: boolean
          cliques?: number
          comissao_pct?: number | null
          created_at?: string
          id?: string
          link?: string
          nome?: string
          plataforma?: string
          preco?: number | null
          slug?: string | null
        }
        Relationships: []
      }
      video_contas_sociais: {
        Row: {
          avatar_url: string | null
          erro: string | null
          handle: string
          nome_exibicao: string | null
          perfil_url: string | null
          pode_publicar: boolean
          rede: string
          status: string
          updated_at: string
          verificado_em: string | null
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          erro?: string | null
          handle?: string
          nome_exibicao?: string | null
          perfil_url?: string | null
          pode_publicar?: boolean
          rede: string
          status?: string
          updated_at?: string
          verificado_em?: string | null
        }
        Update: {
          avatar_url?: string | null
          erro?: string | null
          handle?: string
          nome_exibicao?: string | null
          perfil_url?: string | null
          pode_publicar?: boolean
          rede?: string
          status?: string
          updated_at?: string
          verificado_em?: string | null
        }
        Relationships: []
      }
      video_postagens: {
        Row: {
          agendado_para: string | null
          created_at: string
          erro: string | null
          id: string
          rede: string
          roteiro_id: string | null
          status: string
          url_publicada: string | null
        }
        ComputedFields: never
        Insert: {
          agendado_para?: string | null
          created_at?: string
          erro?: string | null
          id?: string
          rede: string
          roteiro_id?: string | null
          status?: string
          url_publicada?: string | null
        }
        Update: {
          agendado_para?: string | null
          created_at?: string
          erro?: string | null
          id?: string
          rede?: string
          roteiro_id?: string | null
          status?: string
          url_publicada?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "video_postagens_roteiro_id_fkey"
            columns: ["roteiro_id"]
            isOneToOne: false
            referencedRelation: "video_roteiros"
            referencedColumns: ["id"]
          },
        ]
      }
      video_roteiros: {
        Row: {
          cenas: NonNullable<Json>
          created_at: string
          criado_por: string | null
          cta: string | null
          duracao_seg: number
          gancho: string | null
          hashtags: string | null
          id: string
          legenda: string | null
          modelo_video: string
          nicho: string
          produto_id: string | null
          roteiro: string | null
          status: string
          tema: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cenas?: NonNullable<Json>
          created_at?: string
          criado_por?: string | null
          cta?: string | null
          duracao_seg?: number
          gancho?: string | null
          hashtags?: string | null
          id?: string
          legenda?: string | null
          modelo_video?: string
          nicho?: string
          produto_id?: string | null
          roteiro?: string | null
          status?: string
          tema: string
          updated_at?: string
        }
        Update: {
          cenas?: NonNullable<Json>
          created_at?: string
          criado_por?: string | null
          cta?: string | null
          duracao_seg?: number
          gancho?: string | null
          hashtags?: string | null
          id?: string
          legenda?: string | null
          modelo_video?: string
          nicho?: string
          produto_id?: string | null
          roteiro?: string | null
          status?: string
          tema?: string
          updated_at?: string
        }
        Relationships: []
      }
      virtualsms_config: {
        Row: {
          id: string
          limite_mensal_usd: number
          preco_max_usd: number
          ultima_rejeicao_debug: string | null
          ultima_rejeicao_em: string | null
          ultima_rejeicao_motivo: string | null
          ultimo_evento_em: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          limite_mensal_usd?: number
          preco_max_usd?: number
          ultima_rejeicao_debug?: string | null
          ultima_rejeicao_em?: string | null
          ultima_rejeicao_motivo?: string | null
          ultimo_evento_em?: string | null
          updated_at?: string
        }
        Update: {
          id?: string
          limite_mensal_usd?: number
          preco_max_usd?: number
          ultima_rejeicao_debug?: string | null
          ultima_rejeicao_em?: string | null
          ultima_rejeicao_motivo?: string | null
          ultimo_evento_em?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      virtualsms_pedidos: {
        Row: {
          banido_em: string | null
          codigo: string | null
          created_at: string
          criado_por: string | null
          custo: number | null
          ddd: string | null
          expira_em: string | null
          id: string
          numero: string | null
          order_id: string
          pais: string | null
          provider: string
          recebido_em: string | null
          servico: string
          status: string
          texto_sms: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          banido_em?: string | null
          codigo?: string | null
          created_at?: string
          criado_por?: string | null
          custo?: number | null
          ddd?: string | null
          expira_em?: string | null
          id?: string
          numero?: string | null
          order_id: string
          pais?: string | null
          provider?: string
          recebido_em?: string | null
          servico: string
          status?: string
          texto_sms?: string | null
          updated_at?: string
        }
        Update: {
          banido_em?: string | null
          codigo?: string | null
          created_at?: string
          criado_por?: string | null
          custo?: number | null
          ddd?: string | null
          expira_em?: string | null
          id?: string
          numero?: string | null
          order_id?: string
          pais?: string | null
          provider?: string
          recebido_em?: string | null
          servico?: string
          status?: string
          texto_sms?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      voice_campaign_audios: {
        Row: {
          audio_url: string
          campaign_id: string
          created_at: string
          file_name: string
          id: string
        }
        ComputedFields: never
        Insert: {
          audio_url: string
          campaign_id: string
          created_at?: string
          file_name: string
          id?: string
        }
        Update: {
          audio_url?: string
          campaign_id?: string
          created_at?: string
          file_name?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "voice_campaign_audios_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "voice_campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      voice_campaign_contacts: {
        Row: {
          answered_at: string | null
          call_id: string | null
          call_type: string | null
          campaign_id: string
          created_at: string
          duration: number | null
          enviado_em: string | null
          erro_mensagem: string | null
          id: string
          nome: string | null
          status: string
          telefone: string
        }
        ComputedFields: never
        Insert: {
          answered_at?: string | null
          call_id?: string | null
          call_type?: string | null
          campaign_id: string
          created_at?: string
          duration?: number | null
          enviado_em?: string | null
          erro_mensagem?: string | null
          id?: string
          nome?: string | null
          status?: string
          telefone: string
        }
        Update: {
          answered_at?: string | null
          call_id?: string | null
          call_type?: string | null
          campaign_id?: string
          created_at?: string
          duration?: number | null
          enviado_em?: string | null
          erro_mensagem?: string | null
          id?: string
          nome?: string | null
          status?: string
          telefone?: string
        }
        Relationships: [
          {
            foreignKeyName: "voice_campaign_contacts_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "voice_campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      voice_campaigns: {
        Row: {
          audio_url: string | null
          campaign_type: string | null
          created_at: string
          finished_at: string | null
          id: string
          name: string
          started_at: string | null
          status: string
          total_contacts: number
          total_errors: number
          total_sent: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          audio_url?: string | null
          campaign_type?: string | null
          created_at?: string
          finished_at?: string | null
          id?: string
          name: string
          started_at?: string | null
          status?: string
          total_contacts?: number
          total_errors?: number
          total_sent?: number
          user_id: string
        }
        Update: {
          audio_url?: string | null
          campaign_type?: string | null
          created_at?: string
          finished_at?: string | null
          id?: string
          name?: string
          started_at?: string | null
          status?: string
          total_contacts?: number
          total_errors?: number
          total_sent?: number
          user_id?: string
        }
        Relationships: []
      }
      whatsapp_aquecimento_agendamentos: {
        Row: {
          agendado_para: string
          conteudo: string | null
          created_at: string
          id: string
          instancia_destino_id: string
          instancia_origem_id: string
          interacao_id: string | null
          status: string
          tipo: string
        }
        ComputedFields: never
        Insert: {
          agendado_para: string
          conteudo?: string | null
          created_at?: string
          id?: string
          instancia_destino_id: string
          instancia_origem_id: string
          interacao_id?: string | null
          status?: string
          tipo: string
        }
        Update: {
          agendado_para?: string
          conteudo?: string | null
          created_at?: string
          id?: string
          instancia_destino_id?: string
          instancia_origem_id?: string
          interacao_id?: string | null
          status?: string
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_aquecimento_agendamentos_instancia_destino_id_fkey"
            columns: ["instancia_destino_id"]
            isOneToOne: false
            referencedRelation: "user_whatsapp_instances"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_aquecimento_agendamentos_instancia_origem_id_fkey"
            columns: ["instancia_origem_id"]
            isOneToOne: false
            referencedRelation: "user_whatsapp_instances"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_aquecimento_agendamentos_interacao_id_fkey"
            columns: ["interacao_id"]
            isOneToOne: false
            referencedRelation: "whatsapp_aquecimento_interacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_aquecimento_calendario: {
        Row: {
          ativo: boolean
          dia_semana: number
          fator_volume: number
          horario_fim: string
          horario_inicio: string
          pausa_fim: string | null
          pausa_inicio: string | null
          quantidade_status: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          dia_semana: number
          fator_volume?: number
          horario_fim: string
          horario_inicio: string
          pausa_fim?: string | null
          pausa_inicio?: string | null
          quantidade_status?: number
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          dia_semana?: number
          fator_volume?: number
          horario_fim?: string
          horario_inicio?: string
          pausa_fim?: string | null
          pausa_inicio?: string | null
          quantidade_status?: number
          updated_at?: string
        }
        Relationships: []
      }
      whatsapp_aquecimento_config: {
        Row: {
          chave: string
          descricao: string | null
          id: string
          updated_at: string
          valor: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          chave: string
          descricao?: string | null
          id?: string
          updated_at?: string
          valor: NonNullable<Json>
        }
        Update: {
          chave?: string
          descricao?: string | null
          id?: string
          updated_at?: string
          valor?: NonNullable<Json>
        }
        Relationships: []
      }
      whatsapp_aquecimento_dialogos: {
        Row: {
          ativo: boolean
          conteudo: string
          conteudo_resposta_esperada: string | null
          created_at: string
          fase_minima: number
          id: string
          tags: string[] | null
          tipo: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          conteudo: string
          conteudo_resposta_esperada?: string | null
          created_at?: string
          fase_minima?: number
          id?: string
          tags?: string[] | null
          tipo: string
        }
        Update: {
          ativo?: boolean
          conteudo?: string
          conteudo_resposta_esperada?: string | null
          created_at?: string
          fase_minima?: number
          id?: string
          tags?: string[] | null
          tipo?: string
        }
        Relationships: []
      }
      whatsapp_aquecimento_grupo_config: {
        Row: {
          ativo: boolean
          atualizado_em: string
          carencia_horas: number
          grupo_id: string
          max_audios_por_instancia_dia: number
          max_imagens_por_instancia_dia: number
          max_msgs_por_instancia_dia: number
          mix_audio: number
          mix_imagem: number
          mix_texto: number
          msgs_max_dia: number
          msgs_min_dia: number
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          atualizado_em?: string
          carencia_horas?: number
          grupo_id: string
          max_audios_por_instancia_dia?: number
          max_imagens_por_instancia_dia?: number
          max_msgs_por_instancia_dia?: number
          mix_audio?: number
          mix_imagem?: number
          mix_texto?: number
          msgs_max_dia?: number
          msgs_min_dia?: number
        }
        Update: {
          ativo?: boolean
          atualizado_em?: string
          carencia_horas?: number
          grupo_id?: string
          max_audios_por_instancia_dia?: number
          max_imagens_por_instancia_dia?: number
          max_msgs_por_instancia_dia?: number
          mix_audio?: number
          mix_imagem?: number
          mix_texto?: number
          msgs_max_dia?: number
          msgs_min_dia?: number
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_aquecimento_grupo_config_grupo_id_fkey"
            columns: ["grupo_id"]
            isOneToOne: true
            referencedRelation: "whatsapp_aquecimento_grupos"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_aquecimento_grupo_conversas_log: {
        Row: {
          conteudo_preview: string | null
          contexto: string | null
          enviado_em: string
          erro: string | null
          grupo_id: string
          id: string
          instancia_id: string
          sucesso: boolean
          tipo: string
        }
        ComputedFields: never
        Insert: {
          conteudo_preview?: string | null
          contexto?: string | null
          enviado_em?: string
          erro?: string | null
          grupo_id: string
          id?: string
          instancia_id: string
          sucesso?: boolean
          tipo: string
        }
        Update: {
          conteudo_preview?: string | null
          contexto?: string | null
          enviado_em?: string
          erro?: string | null
          grupo_id?: string
          id?: string
          instancia_id?: string
          sucesso?: boolean
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_aquecimento_grupo_conversas_log_grupo_id_fkey"
            columns: ["grupo_id"]
            isOneToOne: false
            referencedRelation: "whatsapp_aquecimento_grupos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_aquecimento_grupo_conversas_log_instancia_id_fkey"
            columns: ["instancia_id"]
            isOneToOne: false
            referencedRelation: "user_whatsapp_instances"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_aquecimento_grupo_dialogos_pool: {
        Row: {
          ativo: boolean
          conteudo: string
          contexto: string
          created_at: string
          id: string
          ordem_na_cena: number
          peso: number
          tipo: string
          vezes_utilizada: number
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          conteudo: string
          contexto: string
          created_at?: string
          id?: string
          ordem_na_cena?: number
          peso?: number
          tipo?: string
          vezes_utilizada?: number
        }
        Update: {
          ativo?: boolean
          conteudo?: string
          contexto?: string
          created_at?: string
          id?: string
          ordem_na_cena?: number
          peso?: number
          tipo?: string
          vezes_utilizada?: number
        }
        Relationships: []
      }
      whatsapp_aquecimento_grupo_membros: {
        Row: {
          adicionado_em: string | null
          adicionado_por_instancia_id: string | null
          atualizado_em: string
          bloqueado_ate: string | null
          criado_em: string
          erro_mensagem: string | null
          grupo_id: string
          id: string
          instancia_id: string
          invite_link: string | null
          promocao_erro: string | null
          promovido_admin: boolean
          promovido_em: string | null
          status: string
          tentativas: number
          ultima_tentativa_em: string | null
        }
        ComputedFields: never
        Insert: {
          adicionado_em?: string | null
          adicionado_por_instancia_id?: string | null
          atualizado_em?: string
          bloqueado_ate?: string | null
          criado_em?: string
          erro_mensagem?: string | null
          grupo_id: string
          id?: string
          instancia_id: string
          invite_link?: string | null
          promocao_erro?: string | null
          promovido_admin?: boolean
          promovido_em?: string | null
          status?: string
          tentativas?: number
          ultima_tentativa_em?: string | null
        }
        Update: {
          adicionado_em?: string | null
          adicionado_por_instancia_id?: string | null
          atualizado_em?: string
          bloqueado_ate?: string | null
          criado_em?: string
          erro_mensagem?: string | null
          grupo_id?: string
          id?: string
          instancia_id?: string
          invite_link?: string | null
          promocao_erro?: string | null
          promovido_admin?: boolean
          promovido_em?: string | null
          status?: string
          tentativas?: number
          ultima_tentativa_em?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_aquecimento_grupo_membros_grupo_id_fkey"
            columns: ["grupo_id"]
            isOneToOne: false
            referencedRelation: "whatsapp_aquecimento_grupos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_aquecimento_grupo_membros_instancia_id_fkey"
            columns: ["instancia_id"]
            isOneToOne: false
            referencedRelation: "user_whatsapp_instances"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_aquecimento_grupos: {
        Row: {
          ativo: boolean
          atualizado_em: string
          auto_add_novas: boolean
          criado_em: string
          group_jid: string
          id: string
          instancia_admin_id: string
          nome: string
          ultimo_erro: string | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          atualizado_em?: string
          auto_add_novas?: boolean
          criado_em?: string
          group_jid: string
          id?: string
          instancia_admin_id: string
          nome: string
          ultimo_erro?: string | null
        }
        Update: {
          ativo?: boolean
          atualizado_em?: string
          auto_add_novas?: boolean
          criado_em?: string
          group_jid?: string
          id?: string
          instancia_admin_id?: string
          nome?: string
          ultimo_erro?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_aquecimento_grupos_instancia_admin_id_fkey"
            columns: ["instancia_admin_id"]
            isOneToOne: false
            referencedRelation: "user_whatsapp_instances"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_aquecimento_instancias: {
        Row: {
          created_at: string
          dias_na_fase: number
          fase: number
          fase_auto: boolean
          id: string
          instancia_id: string
          interacoes_hoje: number
          interacoes_total: number
          limite_diario: number
          mensagens_sem_resposta: number
          pausado_ate: string | null
          pausado_motivo: string | null
          pausado_por_silencio: boolean
          respostas_recebidas: number
          status: string
          ultima_interacao: string | null
          ultimo_aviso_falha: string | null
          ultimo_parceiro_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          dias_na_fase?: number
          fase?: number
          fase_auto?: boolean
          id?: string
          instancia_id: string
          interacoes_hoje?: number
          interacoes_total?: number
          limite_diario?: number
          mensagens_sem_resposta?: number
          pausado_ate?: string | null
          pausado_motivo?: string | null
          pausado_por_silencio?: boolean
          respostas_recebidas?: number
          status?: string
          ultima_interacao?: string | null
          ultimo_aviso_falha?: string | null
          ultimo_parceiro_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          dias_na_fase?: number
          fase?: number
          fase_auto?: boolean
          id?: string
          instancia_id?: string
          interacoes_hoje?: number
          interacoes_total?: number
          limite_diario?: number
          mensagens_sem_resposta?: number
          pausado_ate?: string | null
          pausado_motivo?: string | null
          pausado_por_silencio?: boolean
          respostas_recebidas?: number
          status?: string
          ultima_interacao?: string | null
          ultimo_aviso_falha?: string | null
          ultimo_parceiro_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_aquecimento_instancias_instancia_id_fkey"
            columns: ["instancia_id"]
            isOneToOne: true
            referencedRelation: "user_whatsapp_instances"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_aquecimento_instancias_ultimo_parceiro_id_fkey"
            columns: ["ultimo_parceiro_id"]
            isOneToOne: false
            referencedRelation: "user_whatsapp_instances"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_aquecimento_interacoes: {
        Row: {
          conteudo: string | null
          conteudo_resposta: string | null
          created_at: string
          entregue_em: string | null
          enviado_em: string | null
          id: string
          instancia_destino_id: string
          instancia_origem_id: string
          mensagem_id: string | null
          respondido_em: string | null
          status: string
          tempo_resposta_segundos: number | null
          tipo: string
          tipo_interacao: string
        }
        ComputedFields: never
        Insert: {
          conteudo?: string | null
          conteudo_resposta?: string | null
          created_at?: string
          entregue_em?: string | null
          enviado_em?: string | null
          id?: string
          instancia_destino_id: string
          instancia_origem_id: string
          mensagem_id?: string | null
          respondido_em?: string | null
          status?: string
          tempo_resposta_segundos?: number | null
          tipo: string
          tipo_interacao?: string
        }
        Update: {
          conteudo?: string | null
          conteudo_resposta?: string | null
          created_at?: string
          entregue_em?: string | null
          enviado_em?: string | null
          id?: string
          instancia_destino_id?: string
          instancia_origem_id?: string
          mensagem_id?: string | null
          respondido_em?: string | null
          status?: string
          tempo_resposta_segundos?: number | null
          tipo?: string
          tipo_interacao?: string
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_aquecimento_interacoes_instancia_destino_id_fkey"
            columns: ["instancia_destino_id"]
            isOneToOne: false
            referencedRelation: "user_whatsapp_instances"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_aquecimento_interacoes_instancia_origem_id_fkey"
            columns: ["instancia_origem_id"]
            isOneToOne: false
            referencedRelation: "user_whatsapp_instances"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_aquecimento_status_emojis_pool: {
        Row: {
          ativo: boolean
          criado_em: string
          emoji: string
          id: string
          ordem: number
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          criado_em?: string
          emoji: string
          id?: string
          ordem?: number
        }
        Update: {
          ativo?: boolean
          criado_em?: string
          emoji?: string
          id?: string
          ordem?: number
        }
        Relationships: []
      }
      whatsapp_aquecimento_status_imagens: {
        Row: {
          ativo: boolean
          caption: string | null
          criado_em: string
          id: string
          nome: string
          public_url: string
          storage_path: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          caption?: string | null
          criado_em?: string
          id?: string
          nome: string
          public_url: string
          storage_path: string
          user_id: string
        }
        Update: {
          ativo?: boolean
          caption?: string | null
          criado_em?: string
          id?: string
          nome?: string
          public_url?: string
          storage_path?: string
          user_id?: string
        }
        Relationships: []
      }
      whatsapp_aquecimento_status_interacoes: {
        Row: {
          agendado_para: string
          conteudo: string | null
          criado_em: string
          erro: string | null
          executado_em: string | null
          id: string
          instancia_id: string
          status_log_id: string
          sucesso: boolean | null
          tipo: string
        }
        ComputedFields: never
        Insert: {
          agendado_para?: string
          conteudo?: string | null
          criado_em?: string
          erro?: string | null
          executado_em?: string | null
          id?: string
          instancia_id: string
          status_log_id: string
          sucesso?: boolean | null
          tipo: string
        }
        Update: {
          agendado_para?: string
          conteudo?: string | null
          criado_em?: string
          erro?: string | null
          executado_em?: string | null
          id?: string
          instancia_id?: string
          status_log_id?: string
          sucesso?: boolean | null
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_aquecimento_status_interacoes_instancia_id_fkey"
            columns: ["instancia_id"]
            isOneToOne: false
            referencedRelation: "user_whatsapp_instances"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_aquecimento_status_interacoes_status_log_id_fkey"
            columns: ["status_log_id"]
            isOneToOne: false
            referencedRelation: "whatsapp_aquecimento_status_log"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_aquecimento_status_log: {
        Row: {
          conteudo: string | null
          conteudo_url: string | null
          erro: string | null
          id: string
          imagem_id: string | null
          instancia_id: string
          postado_em: string
          proximo_post_em: string | null
          resultado: string
          status: string
          tipo: string
          whatsapp_msg_id: string | null
        }
        ComputedFields: never
        Insert: {
          conteudo?: string | null
          conteudo_url?: string | null
          erro?: string | null
          id?: string
          imagem_id?: string | null
          instancia_id: string
          postado_em?: string
          proximo_post_em?: string | null
          resultado?: string
          status?: string
          tipo?: string
          whatsapp_msg_id?: string | null
        }
        Update: {
          conteudo?: string | null
          conteudo_url?: string | null
          erro?: string | null
          id?: string
          imagem_id?: string | null
          instancia_id?: string
          postado_em?: string
          proximo_post_em?: string | null
          resultado?: string
          status?: string
          tipo?: string
          whatsapp_msg_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_aquecimento_status_log_instancia_id_fkey"
            columns: ["instancia_id"]
            isOneToOne: false
            referencedRelation: "user_whatsapp_instances"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_aquecimento_status_respostas_pool: {
        Row: {
          ativo: boolean
          criado_em: string
          id: string
          texto: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          criado_em?: string
          id?: string
          texto: string
        }
        Update: {
          ativo?: boolean
          criado_em?: string
          id?: string
          texto?: string
        }
        Relationships: []
      }
      whatsapp_chamadas: {
        Row: {
          atualizado_em: string
          call_id: string | null
          contato_id: string | null
          created_at: string
          custo_estimado: number | null
          data_fim: string | null
          data_inicio: string
          duracao_segundos: number
          erro: string | null
          funcionario_id: string | null
          id: string
          instancia_id: string | null
          observacao: string | null
          phone_number_id: string | null
          sdp_answer: string | null
          sdp_offer: string | null
          status: string
          telefone: string
          tipo_chamada: string
          waba_id: string | null
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          call_id?: string | null
          contato_id?: string | null
          created_at?: string
          custo_estimado?: number | null
          data_fim?: string | null
          data_inicio?: string
          duracao_segundos?: number
          erro?: string | null
          funcionario_id?: string | null
          id?: string
          instancia_id?: string | null
          observacao?: string | null
          phone_number_id?: string | null
          sdp_answer?: string | null
          sdp_offer?: string | null
          status?: string
          telefone: string
          tipo_chamada?: string
          waba_id?: string | null
        }
        Update: {
          atualizado_em?: string
          call_id?: string | null
          contato_id?: string | null
          created_at?: string
          custo_estimado?: number | null
          data_fim?: string | null
          data_inicio?: string
          duracao_segundos?: number
          erro?: string | null
          funcionario_id?: string | null
          id?: string
          instancia_id?: string | null
          observacao?: string | null
          phone_number_id?: string | null
          sdp_answer?: string | null
          sdp_offer?: string | null
          status?: string
          telefone?: string
          tipo_chamada?: string
          waba_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_chamadas_contato_id_fkey"
            columns: ["contato_id"]
            isOneToOne: false
            referencedRelation: "meta_whatsapp_contatos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_chamadas_instancia_id_fkey"
            columns: ["instancia_id"]
            isOneToOne: false
            referencedRelation: "meta_whatsapp_instances"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_chip_eventos: {
        Row: {
          detalhe: string | null
          id: string
          instancia_id: string
          registrado_em: string
          tipo_evento: string
        }
        ComputedFields: never
        Insert: {
          detalhe?: string | null
          id?: string
          instancia_id: string
          registrado_em?: string
          tipo_evento: string
        }
        Update: {
          detalhe?: string | null
          id?: string
          instancia_id?: string
          registrado_em?: string
          tipo_evento?: string
        }
        Relationships: []
      }
      whatsapp_contato_etiquetas: {
        Row: {
          contato_id: string
          criado_em: string
          etiqueta_id: string
          id: string
        }
        ComputedFields: never
        Insert: {
          contato_id: string
          criado_em?: string
          etiqueta_id: string
          id?: string
        }
        Update: {
          contato_id?: string
          criado_em?: string
          etiqueta_id?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_contato_etiquetas_contato_id_fkey"
            columns: ["contato_id"]
            isOneToOne: false
            referencedRelation: "whatsapp_contatos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_contato_etiquetas_etiqueta_id_fkey"
            columns: ["etiqueta_id"]
            isOneToOne: false
            referencedRelation: "whatsapp_etiquetas"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_contatos: {
        Row: {
          arquivado: boolean
          criado_em: string
          fixado: boolean
          foto_atualizada_em: string | null
          foto_url: string | null
          id: string
          instancia_id: string
          nao_lido: number
          nome: string | null
          telefone: string
          ultima_mensagem: string | null
          ultima_mensagem_em: string | null
        }
        ComputedFields: never
        Insert: {
          arquivado?: boolean
          criado_em?: string
          fixado?: boolean
          foto_atualizada_em?: string | null
          foto_url?: string | null
          id?: string
          instancia_id: string
          nao_lido?: number
          nome?: string | null
          telefone: string
          ultima_mensagem?: string | null
          ultima_mensagem_em?: string | null
        }
        Update: {
          arquivado?: boolean
          criado_em?: string
          fixado?: boolean
          foto_atualizada_em?: string | null
          foto_url?: string | null
          id?: string
          instancia_id?: string
          nao_lido?: number
          nome?: string | null
          telefone?: string
          ultima_mensagem?: string | null
          ultima_mensagem_em?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_contatos_instancia_id_fkey"
            columns: ["instancia_id"]
            isOneToOne: false
            referencedRelation: "user_whatsapp_instances"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_contatos_agenda_salvos: {
        Row: {
          instancia_id: string
          nome_salvo: string | null
          numero_destino: string
          salvo_em: string
        }
        ComputedFields: never
        Insert: {
          instancia_id: string
          nome_salvo?: string | null
          numero_destino: string
          salvo_em?: string
        }
        Update: {
          instancia_id?: string
          nome_salvo?: string | null
          numero_destino?: string
          salvo_em?: string
        }
        Relationships: []
      }
      whatsapp_conversas_auditoria: {
        Row: {
          created_at: string
          etapa: string
          http_status: number | null
          id: string
          instancia_destino_id: string | null
          instancia_origem_id: string | null
          mensagem_original: string | null
          motivo: string | null
          numero_destino: string | null
          numero_origem: string | null
          resposta_gerada: string | null
          status: string
          tempo_resposta_ms: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          etapa: string
          http_status?: number | null
          id?: string
          instancia_destino_id?: string | null
          instancia_origem_id?: string | null
          mensagem_original?: string | null
          motivo?: string | null
          numero_destino?: string | null
          numero_origem?: string | null
          resposta_gerada?: string | null
          status: string
          tempo_resposta_ms?: number | null
        }
        Update: {
          created_at?: string
          etapa?: string
          http_status?: number | null
          id?: string
          instancia_destino_id?: string | null
          instancia_origem_id?: string | null
          mensagem_original?: string | null
          motivo?: string | null
          numero_destino?: string | null
          numero_origem?: string | null
          resposta_gerada?: string | null
          status?: string
          tempo_resposta_ms?: number | null
        }
        Relationships: []
      }
      whatsapp_conversas_ia: {
        Row: {
          historico: NonNullable<Json>
          id: string
          inicio_em: string
          instancia_destino_id: string | null
          instancia_origem_id: string | null
          max_trocas: number
          status: string
          total_trocas: number
          ultima_msg_em: string
        }
        ComputedFields: never
        Insert: {
          historico?: NonNullable<Json>
          id?: string
          inicio_em?: string
          instancia_destino_id?: string | null
          instancia_origem_id?: string | null
          max_trocas?: number
          status?: string
          total_trocas?: number
          ultima_msg_em?: string
        }
        Update: {
          historico?: NonNullable<Json>
          id?: string
          inicio_em?: string
          instancia_destino_id?: string | null
          instancia_origem_id?: string | null
          max_trocas?: number
          status?: string
          total_trocas?: number
          ultima_msg_em?: string
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_conversas_ia_instancia_destino_id_fkey"
            columns: ["instancia_destino_id"]
            isOneToOne: false
            referencedRelation: "user_whatsapp_instances"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_conversas_ia_instancia_origem_id_fkey"
            columns: ["instancia_origem_id"]
            isOneToOne: false
            referencedRelation: "user_whatsapp_instances"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_dialogos_pool: {
        Row: {
          ativo: boolean
          contexto: string
          created_at: string
          fase_minima: number
          gatilho: string[]
          id: string
          peso: number
          resposta: string
          tipo: string
          vezes_utilizada: number
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          contexto: string
          created_at?: string
          fase_minima?: number
          gatilho?: string[]
          id?: string
          peso?: number
          resposta: string
          tipo?: string
          vezes_utilizada?: number
        }
        Update: {
          ativo?: boolean
          contexto?: string
          created_at?: string
          fase_minima?: number
          gatilho?: string[]
          id?: string
          peso?: number
          resposta?: string
          tipo?: string
          vezes_utilizada?: number
        }
        Relationships: []
      }
      whatsapp_dialogos_uso: {
        Row: {
          dialogo_id: string
          id: string
          numero_destino: string
          usado_em: string
        }
        ComputedFields: never
        Insert: {
          dialogo_id: string
          id?: string
          numero_destino: string
          usado_em?: string
        }
        Update: {
          dialogo_id?: string
          id?: string
          numero_destino?: string
          usado_em?: string
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_dialogos_uso_dialogo_id_fkey"
            columns: ["dialogo_id"]
            isOneToOne: false
            referencedRelation: "whatsapp_dialogos_pool"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_etiquetas: {
        Row: {
          cor: string
          criado_em: string
          id: string
          nome: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cor?: string
          criado_em?: string
          id?: string
          nome: string
          user_id: string
        }
        Update: {
          cor?: string
          criado_em?: string
          id?: string
          nome?: string
          user_id?: string
        }
        Relationships: []
      }
      whatsapp_fila: {
        Row: {
          agendado_para: string
          cliente_nome: string | null
          criado_em: string | null
          enviado_em: string | null
          erro_mensagem: string | null
          id: string
          instance_token: string | null
          mensagem: string
          pagamento_id: string
          server_url: string | null
          status: string | null
          telefone: string
          tipo_lembrete: string
        }
        ComputedFields: never
        Insert: {
          agendado_para: string
          cliente_nome?: string | null
          criado_em?: string | null
          enviado_em?: string | null
          erro_mensagem?: string | null
          id?: string
          instance_token?: string | null
          mensagem: string
          pagamento_id: string
          server_url?: string | null
          status?: string | null
          telefone: string
          tipo_lembrete: string
        }
        Update: {
          agendado_para?: string
          cliente_nome?: string | null
          criado_em?: string | null
          enviado_em?: string | null
          erro_mensagem?: string | null
          id?: string
          instance_token?: string | null
          mensagem?: string
          pagamento_id?: string
          server_url?: string | null
          status?: string | null
          telefone?: string
          tipo_lembrete?: string
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_fila_pagamento_id_fkey"
            columns: ["pagamento_id"]
            isOneToOne: false
            referencedRelation: "pagamentos"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_lembretes_log: {
        Row: {
          enviado_em: string | null
          erro_mensagem: string | null
          id: string
          pagamento_id: string
          sucesso: boolean | null
          tipo_lembrete: string
        }
        ComputedFields: never
        Insert: {
          enviado_em?: string | null
          erro_mensagem?: string | null
          id?: string
          pagamento_id: string
          sucesso?: boolean | null
          tipo_lembrete: string
        }
        Update: {
          enviado_em?: string | null
          erro_mensagem?: string | null
          id?: string
          pagamento_id?: string
          sucesso?: boolean | null
          tipo_lembrete?: string
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_lembretes_log_pagamento_id_fkey"
            columns: ["pagamento_id"]
            isOneToOne: false
            referencedRelation: "pagamentos"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_mensagens: {
        Row: {
          conteudo: string
          criado_em: string
          direcao: string
          id: string
          instancia_id: string
          lida: boolean
          media_url: string | null
          nome_contato: string | null
          provedor: string
          quoted_conteudo: string | null
          quoted_direcao: string | null
          quoted_msg_id: string | null
          status_envio: string
          telefone_remoto: string
          timestamp_msg: string
          tipo_conteudo: string
          whatsapp_msg_id: string | null
        }
        ComputedFields: never
        Insert: {
          conteudo?: string
          criado_em?: string
          direcao?: string
          id?: string
          instancia_id: string
          lida?: boolean
          media_url?: string | null
          nome_contato?: string | null
          provedor?: string
          quoted_conteudo?: string | null
          quoted_direcao?: string | null
          quoted_msg_id?: string | null
          status_envio?: string
          telefone_remoto: string
          timestamp_msg?: string
          tipo_conteudo?: string
          whatsapp_msg_id?: string | null
        }
        Update: {
          conteudo?: string
          criado_em?: string
          direcao?: string
          id?: string
          instancia_id?: string
          lida?: boolean
          media_url?: string | null
          nome_contato?: string | null
          provedor?: string
          quoted_conteudo?: string | null
          quoted_direcao?: string | null
          quoted_msg_id?: string | null
          status_envio?: string
          telefone_remoto?: string
          timestamp_msg?: string
          tipo_conteudo?: string
          whatsapp_msg_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_mensagens_instancia_id_fkey"
            columns: ["instancia_id"]
            isOneToOne: false
            referencedRelation: "user_whatsapp_instances"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_mensagens_rapidas: {
        Row: {
          arquivado: boolean
          audio_url: string | null
          botoes_choices: Json | null
          botoes_texto: string | null
          conteudo: string | null
          criado_em: string
          id: string
          ordem: number | null
          tipo: string
          titulo: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          arquivado?: boolean
          audio_url?: string | null
          botoes_choices?: Json | null
          botoes_texto?: string | null
          conteudo?: string | null
          criado_em?: string
          id?: string
          ordem?: number | null
          tipo?: string
          titulo: string
          user_id: string
        }
        Update: {
          arquivado?: boolean
          audio_url?: string | null
          botoes_choices?: Json | null
          botoes_texto?: string | null
          conteudo?: string | null
          criado_em?: string
          id?: string
          ordem?: number | null
          tipo?: string
          titulo?: string
          user_id?: string
        }
        Relationships: []
      }
      whatsapp_perfil_completacao_log: {
        Row: {
          acao: string
          criado_em: string
          erro: string | null
          id: string
          instancia_id: string
          status: string
          valor_aplicado: string | null
        }
        ComputedFields: never
        Insert: {
          acao: string
          criado_em?: string
          erro?: string | null
          id?: string
          instancia_id: string
          status?: string
          valor_aplicado?: string | null
        }
        Update: {
          acao?: string
          criado_em?: string
          erro?: string | null
          id?: string
          instancia_id?: string
          status?: string
          valor_aplicado?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      acionamento_vincular_telefone_cpf: {
        Args: { _pares: Json }
        Returns: number
      }
      acordos_ativos_por_destinatarios: {
        Args: { _cpfs: string[]; _sufixos: string[] }
        Returns: {
          acordo_id: string
          cliente_nome: string
          cpf: string
          cpf_norm: string
          criado_em: string
          empresa: string
          responsavel: string
          status: string
          sufixo: string
          telefone: string
        }[]
      }
      acordos_parcelas_resumo: {
        Args: { p_acordo_ids: string[] }
        Returns: {
          acordo_id: string
          datas: string[]
          ultima_paga_data: string
          ultima_paga_numero: number
          ultima_pendente_data: string
        }[]
      }
      admin_definir_cliente_usa: {
        Args: {
          _dias_extra?: number
          _teste: boolean
          _usa_b2b: boolean
          _user_id: string
        }
        Returns: {
          atualizado_em: string
          criado_em: string
          ia_ativa: boolean
          idioma: string
          idioma_interface: string
          limite_respostas: number
          prompt_ia: string
          respostas_usadas: number
          teste_ate: string | null
          usa_b2b: boolean
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "cliente_usa_config"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      admin_definir_equipe_ume: {
        Args: { _equipe: string; _user_id: string }
        Returns: undefined
      }
      alerta_promo_reservar: {
        Args: {
          p_chave: string
          p_custo?: number
          p_produto?: string
          p_tipo: string
        }
        Returns: Json
      }
      alterar_credor_acordo: {
        Args: { p_acordo_id: string; p_novo_credor: string }
        Returns: {
          atualizado_em: string
          boleto_enviado: boolean
          cliente_cpf: string | null
          cliente_nome: string
          cliente_telefone: string | null
          comissao_total: number
          criado_em: string
          data_primeiro_pagamento: string
          dias_atraso: number
          duplicado_verificado: boolean
          empresa: string
          id: string
          instancia_negociacao_id: string | null
          observacoes: string | null
          parcelas: number
          percentual_comissao: number
          status: string
          telefone_confirmado_em: string | null
          telefone_confirmado_por: string | null
          termo_formalizacao_metodo: string | null
          termo_formalizacao_status: string
          termo_formalizado_em: string | null
          termo_formalizado_por: string | null
          termo_meta_contato_id: string | null
          termo_meta_instancia_id: string | null
          ume_renegotiation_id: string | null
          user_id: string
          valor_parcela: number
          valor_total: number
          whatsapp_opt_in: boolean
          whatsapp_opt_in_em: string | null
          whatsapp_opt_in_origem: string | null
        }
        SetofOptions: {
          from: "*"
          to: "acordos"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      alterar_operador_acordo: {
        Args: { p_acordo_id: string; p_novo_user_id: string }
        Returns: undefined
      }
      alterar_vencimento_parcela_global: {
        Args: { p_nova_data: string; p_pagamento_id: string }
        Returns: {
          acordo_id: string
          comissao_parcela: number
          criado_em: string
          data_paga: string | null
          data_prevista: string
          id: string
          numero_parcela: number
          status: string
          ume_payment_id: string | null
          valor_parcela: number
        }
        SetofOptions: {
          from: "*"
          to: "pagamentos"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      amaral_marcar_acordo: {
        Args: { _contato: string; _marcado: boolean }
        Returns: boolean
      }
      apify_incrementar_uso: { Args: { _qtd?: number }; Returns: number }
      apify_status_uso: {
        Args: Record<PropertyKey, never>
        Returns: {
          alerta_percentual: number
          data_reset: string
          limite: number
          mes_referencia: string
          nivel: string
          percentual_consumido: number
          pode_buscar: boolean
          total_chamadas: number
        }[]
      }
      atendente_por_telefone_consulta: {
        Args: { p_dias?: number; p_suffix: string }
        Returns: {
          consultado_em: string
          cpf: string
          nome: string
          user_id: string
        }[]
      }
      ativar_base_novo_mundo: { Args: { p_ativo: boolean }; Returns: undefined }
      ativar_meta_instancia_pool: {
        Args: { p_instancia_id: string }
        Returns: {
          access_token: string | null
          aquecimento_meta_ativo: boolean
          aquecimento_qualidade_permitido: boolean
          ativo: boolean
          atualizado_em: string
          business_id: string | null
          certificado_limite_diario: number
          chamadas_habilitadas: boolean
          criado_em: string
          data_ativacao_api: string | null
          dias_green_consecutivos: number
          display_phone: string | null
          enviados_hoje: number
          estado_pool: string | null
          excluida_em: string | null
          excluida_por: string | null
          fase_rampup: string | null
          folder_padrao_fixo: boolean
          folder_padrao_id: string | null
          green_contado_dia: string | null
          id: string
          instancia_teste_aquecimento: boolean
          messaging_limit_manual: string | null
          messaging_limit_source: string | null
          messaging_limit_synced_at: string | null
          meta_bm_id: string | null
          meta_name_status: string | null
          meta_perfil_sync_em: string | null
          meta_profile_about: string | null
          meta_profile_pic_url: string | null
          meta_verified_name: string | null
          nome: string
          observacao: string | null
          partner_client_id: string | null
          pausa_automatica_ate: string | null
          pausa_automatica_motivo: string | null
          phone_number_id: string | null
          pool_fora_manual: boolean
          pool_fora_manual_em: string | null
          pool_fora_manual_por: string | null
          provider: string
          qualidade_leitura_erro: string | null
          qualidade_leitura_ok: boolean | null
          qualidade_liberada_em: string | null
          qualidade_liberada_manual: boolean
          quarentena_ate: string | null
          quarentena_motivo: string | null
          rajada_taxa_atual: number
          rajada_ultimo_ajuste_em: string | null
          rate_limit_ate: string | null
          recuperacao_ativa: boolean
          recuperacao_desde: string | null
          recuperacao_msgs_meta_dia: number | null
          recuperacao_proximo_envio_em: string | null
          recuperacao_ultimo_envio_em: string | null
          saude_ban_info: Json | null
          saude_checked_at: string | null
          saude_name_status: string | null
          saude_quality: string | null
          saude_raw: Json | null
          saude_restricoes: Json | null
          saude_status: string | null
          saude_throughput: Json | null
          saude_tier: string | null
          score_saude_cache: number | null
          templates_auto_copiar: boolean
          templates_auto_iniciado_em: string | null
          templates_auto_pausado_ate: string | null
          templates_auto_rejeicoes_seguidas: number
          templates_auto_status: string | null
          templates_resync_pendente: boolean
          tenant_id: string
          teste_aquecimento_ativado_em: string | null
          teste_aquecimento_ultimo_erro: string | null
          teste_aquecimento_validado_em: string | null
          teto_escada: number | null
          throughput_level: string | null
          tier_diario: number
          uazapi_instance_id: string | null
          ultimo_reset: string
          user_id: string
          waba_id: string | null
          webhook_callback_url: string | null
          webhook_perda_suspeita: Json | null
          webhook_reinscrito_em: string | null
          webhook_saude_status: string | null
          webhook_saude_verificado_em: string | null
          webhook_ultimo_erro: string | null
          webhook_verify_token: string | null
        }
        SetofOptions: {
          from: "*"
          to: "meta_whatsapp_instances"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      ativar_recuperacao_cadastral_autorizada: {
        Args: { p_owner: string }
        Returns: boolean
      }
      atribuir_atendente_conversa: {
        Args: { p_contato_id: string; p_etiqueta_preferida?: string }
        Returns: string
      }
      atribuir_atendente_rodizio: {
        Args: { p_contato_id: string; p_somente_ia?: boolean }
        Returns: string
      }
      autorizar_aumento_recuperacao_30: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      benchmark_publico: { Args: { p_token: string }; Returns: Json }
      blacklist_aquecimento_auto_respondedor: {
        Args: { _respondedor_id: string }
        Returns: {
          telefone: string
          telefone_sufixo: string
        }[]
      }
      blacklist_saida_cadastral: {
        Args: { p_instancia: string; p_telefone: string; p_texto: string }
        Returns: undefined
      }
      blacklist_saida_novo_mundo: {
        Args: { p_instancia: string; p_telefone: string; p_texto: string }
        Returns: undefined
      }
      buscar_aberturas_cnpj_certificado_por_telefone: {
        Args: { p_suffixes: string[] }
        Returns: {
          data_abertura: string
          suffix: string
        }[]
      }
      buscar_devedores_por_documento: {
        Args: { p_credor?: string; p_doc: string }
        Returns: {
          contrato: string
          cpf: string
          credor: string
          data_vencimento: string
          descricao: string
          estagio: string
          id: string
          nome: string
          telefone: string
          valor_atualizado: number
          valor_original: number
        }[]
      }
      buscar_nomes_crm_por_telefone_suffix: {
        Args: { p_suffixes: string[] }
        Returns: {
          nome: string
          suffix: string
        }[]
      }
      campanha_meta_instancias_leitura: {
        Args: { _job_id: string }
        Returns: Json
      }
      campanha_meta_logs: {
        Args: { _job_id: string; _wamids: string[] }
        Returns: {
          enviado_em: string
          erro: string
          status: string
          wa_message_id: string
        }[]
      }
      campanha_meta_resultado_ao_vivo: {
        Args: { _job_id: string }
        Returns: {
          acordos_fechados: number
          acordos_valor: number
          calculado_em: string
          contatos_responderam: number
          conversas_abertas: number
          created_at: string
          enviados: number
          falhas: number
          job_id: string
          respostas: number
          taxa_acordo: number
          taxa_resposta: number
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "envio_meta_job_resultado"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      can_access_meta_folder: {
        Args: { _folder: string; _uid: string }
        Returns: boolean
      }
      can_access_meta_inbox_default: {
        Args: { _uid: string }
        Returns: boolean
      }
      can_rename_meta_inbox_folder: {
        Args: { _folder_id: string; _uid: string }
        Returns: boolean
      }
      can_send_meta_inbox_message: {
        Args: {
          _allow_new?: boolean
          _contato_id?: string
          _folder_id?: string
          _instancia_id?: string
          _recipient?: string
          _uid: string
        }
        Returns: boolean
      }
      can_upload_inbox_media_for_conversation: {
        Args: { _object_name: string; _uid: string }
        Returns: boolean
      }
      can_view_credor: {
        Args: { _credor: string; _user: string }
        Returns: boolean
      }
      can_view_devedor_cpf: {
        Args: { _cpf: string; _user: string }
        Returns: boolean
      }
      can_view_devedor_id: {
        Args: { _devedor_id: string; _user: string }
        Returns: boolean
      }
      can_view_meta_contato_folder: {
        Args: { _folder: string; _uid: string }
        Returns: boolean
      }
      can_view_meta_webhook_media: {
        Args: { _object_name: string }
        Returns: boolean
      }
      can_view_uazapi_inbox_media: {
        Args: { _object_name: string; _uid: string }
        Returns: boolean
      }
      carteira_sftp_candidatos: {
        Args: {
          p_dias_fadiga: number
          p_limite_odres: number
          p_limite_ume: number
        }
        Returns: {
          atraso: number
          avista: number
          cpf: string
          credor: string
          nome: string
          novo: boolean
          score: number
          telefone: string
        }[]
      }
      carteira_sftp_candidatos_json: {
        Args: {
          p_dias_odres: number
          p_dias_ume: number
          p_limite_odres: number
          p_limite_ume: number
        }
        Returns: Json
      }
      carteira_ume_quitacao_candidatos_json: {
        Args: { p_dias: number; p_limite: number; p_teto: number }
        Returns: Json
      }
      certificado_redistribuir_pendentes_instancia: {
        Args: { p_instancia_id: string; p_job_id: string; p_limite?: number }
        Returns: number
      }
      certificado_redistribuir_pendentes_job: {
        Args: { p_job_id: string }
        Returns: {
          instancia_id: string
          quantidade: number
        }[]
      }
      certificado_reservar_lote_instancia: {
        Args: {
          p_bm_id: string
          p_candidatos: Json
          p_instancia_id: string
          p_job_id: string
          p_limite: number
          p_template_idioma: string
          p_template_nome: string
        }
        Returns: {
          id: string
          lead_id: string
        }[]
      }
      certificado_reservar_orcamento_envio: {
        Args: { p_custo: number; p_dia: string }
        Returns: boolean
      }
      certificado_sufixos_usados_por_candidatos: {
        Args: { p_sufixos: string[] }
        Returns: string[]
      }
      chatbot_append_buffer: {
        Args: { p_telefone: string; p_texto: string; p_timestamp: string }
        Returns: undefined
      }
      claim_agradecimento_cadastral: {
        Args: { p_log: string }
        Returns: boolean
      }
      claim_base_novo_mundo: {
        Args: { p_owner: string; p_token: string }
        Returns: boolean
      }
      claim_meta_template_pacing: {
        Args: { p_instancia_id: string; p_mestre_id: string }
        Returns: Json
      }
      claim_meta_templates_sync_diario: {
        Args: { p_force?: boolean; p_lock_minutes?: number }
        Returns: boolean
      }
      claim_reposicao_cadastral: {
        Args: { p_owner: string; p_token: string }
        Returns: boolean
      }
      clara_claim_message: {
        Args: { p_contato_id: string; p_entrada_id: string }
        Returns: boolean
      }
      clara_complete_message: {
        Args: {
          p_aguardando_humano: boolean
          p_contato_id: string
          p_contexto: Json
          p_entrada_id: string
          p_etapa: string
          p_optout: boolean
          p_ultima_resposta_em: string
        }
        Returns: boolean
      }
      clara_finish_message: {
        Args: { p_contato_id: string; p_entrada_id: string }
        Returns: undefined
      }
      cobmais_blacklist_status: {
        Args: { p_sufixos: string[] }
        Returns: {
          categoria: string
          motivo: string
          telefone_sufixo: string
        }[]
      }
      cobmais_blacklist_telefone: {
        Args: {
          p_bloquear: boolean
          p_cpf: string
          p_credor: string
          p_nome: string
          p_telefone: string
        }
        Returns: undefined
      }
      cobmais_ficha: { Args: { p_cpf: string }; Returns: Json }
      cobmais_pesquisar: {
        Args: {
          p_acordo?: string
          p_atraso_ate?: number
          p_atraso_de?: number
          p_contrato?: string
          p_cpf?: string
          p_credor?: string
          p_nome?: string
          p_telefone?: string
        }
        Returns: Json
      }
      cobmais_pode_acessar: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      cobmais_resumo: { Args: Record<PropertyKey, never>; Returns: Json }
      comite_carteira_nm_agregar: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      comite_carteira_nm_intocados: {
        Args: { p_limit?: number }
        Returns: {
          cpf_cnpj: string
          faixa: string
          nome: string
          risco: number
        }[]
      }
      comite_carteira_nm_kpis_extras: {
        Args: { p_mes_ano: string }
        Returns: Json
      }
      comparativo_mensal_global: {
        Args: {
          p_fim_anterior: string
          p_fim_atual: string
          p_inicio_anterior: string
          p_inicio_atual: string
        }
        Returns: Json
      }
      consulta_cpf_nao_lidas: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      consulta_cpf_stats_7d: {
        Args: Record<PropertyKey, never>
        Returns: {
          dia: string
          total: number
        }[]
      }
      consulta_ume_acordos: {
        Args: { p_cpf: string; p_offset?: number }
        Returns: Json
      }
      consultar_acordo_ativo_por_cpf: {
        Args: { p_cpf: string }
        Returns: {
          acordo_criado_em: string
          acordo_status: string
          funcionario_nome: string
        }[]
      }
      consultar_debitos_por_cpf: {
        Args: { p_cpf: string }
        Returns: {
          contrato: string
          cpf: string
          credor: string
          data_vencimento: string
          descricao: string
          id: string
          nome: string
          valor_atualizado: number
          valor_original: number
        }[]
      }
      consultar_parcelas_acordo_por_cpf: {
        Args: { p_cpf: string }
        Returns: {
          data_paga: string
          data_prevista: string
          numero_parcela: number
          status: string
          total_parcelas: number
          valor_parcela: number
          valor_total_acordo: number
        }[]
      }
      contar_acordos_hoje: { Args: Record<PropertyKey, never>; Returns: number }
      contar_acordos_hoje_por_usuario: {
        Args: { p_user_id?: string }
        Returns: number
      }
      cpf_acordo_funcionario_nome: { Args: { p_cpf: string }; Returns: string }
      cpf_has_acordo: { Args: { p_cpf: string }; Returns: boolean }
      cpf_normalize: { Args: { cpf_input: string }; Returns: string }
      cpf_ultimo_acordo_quebrado: { Args: { p_cpf: string }; Returns: boolean }
      definir_certificado_uazapi_verificadora: {
        Args: { p_ativa: boolean; p_instancia_id: string }
        Returns: undefined
      }
      definir_instancia_notificacao_uazapi: {
        Args: { p_ativa: boolean; p_instancia_id: string }
        Returns: boolean
      }
      definir_pagamento_parcela_global: {
        Args: { p_pagamento_id: string; p_pago: boolean }
        Returns: Json
      }
      definir_ponto_exigencia: { Args: { p_ativo: boolean }; Returns: boolean }
      definir_uazapi_inbox_meta: {
        Args: { p_ativo: boolean; p_instancia_id: string }
        Returns: undefined
      }
      delete_acordo_atomico: {
        Args: { p_acordo_id: string }
        Returns: undefined
      }
      delete_importacao_em_lotes: {
        Args: { p_importacao_id: string }
        Returns: Json
      }
      desfazer_meta_contato_nao_cliente: {
        Args: { _telefone_sufixo: string }
        Returns: boolean
      }
      discador_3c_atualizar_chamada: {
        Args: {
          p_agente: number
          p_campanha: number
          p_chamada: string
          p_conectado: string
          p_cpf: string
          p_user: string
        }
        Returns: undefined
      }
      discador_3c_carteira: {
        Args: { p_depois?: string; p_limite?: number }
        Returns: Json
      }
      discador_3c_pode_acessar: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      discador_3c_reservar: { Args: { p_id: string }; Returns: boolean }
      discador_3c_reservar_destinos: {
        Args: { p_contatos: Json; p_id: string }
        Returns: Json
      }
      discador_3c_reservar_snapshot: { Args: { p_id: string }; Returns: Json }
      economia_meta_filtrar: { Args: { p_sufixos: string[] }; Returns: Json }
      editar_acordo_proprio: {
        Args: { p_acordo_id: string; p_parcelas?: Json; p_telefone: string }
        Returns: {
          atualizado_em: string
          boleto_enviado: boolean
          cliente_cpf: string | null
          cliente_nome: string
          cliente_telefone: string | null
          comissao_total: number
          criado_em: string
          data_primeiro_pagamento: string
          dias_atraso: number
          duplicado_verificado: boolean
          empresa: string
          id: string
          instancia_negociacao_id: string | null
          observacoes: string | null
          parcelas: number
          percentual_comissao: number
          status: string
          telefone_confirmado_em: string | null
          telefone_confirmado_por: string | null
          termo_formalizacao_metodo: string | null
          termo_formalizacao_status: string
          termo_formalizado_em: string | null
          termo_formalizado_por: string | null
          termo_meta_contato_id: string | null
          termo_meta_instancia_id: string | null
          ume_renegotiation_id: string | null
          user_id: string
          valor_parcela: number
          valor_total: number
          whatsapp_opt_in: boolean
          whatsapp_opt_in_em: string | null
          whatsapp_opt_in_origem: string | null
        }
        SetofOptions: {
          from: "*"
          to: "acordos"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      editar_acordo_proprio_completo: {
        Args: {
          p_acordo_id: string
          p_cpf: string
          p_nome: string
          p_novas?: Json
          p_parcelas?: Json
          p_quantidade: number
          p_telefone: string
        }
        Returns: {
          atualizado_em: string
          boleto_enviado: boolean
          cliente_cpf: string | null
          cliente_nome: string
          cliente_telefone: string | null
          comissao_total: number
          criado_em: string
          data_primeiro_pagamento: string
          dias_atraso: number
          duplicado_verificado: boolean
          empresa: string
          id: string
          instancia_negociacao_id: string | null
          observacoes: string | null
          parcelas: number
          percentual_comissao: number
          status: string
          telefone_confirmado_em: string | null
          telefone_confirmado_por: string | null
          termo_formalizacao_metodo: string | null
          termo_formalizacao_status: string
          termo_formalizado_em: string | null
          termo_formalizado_por: string | null
          termo_meta_contato_id: string | null
          termo_meta_instancia_id: string | null
          ume_renegotiation_id: string | null
          user_id: string
          valor_parcela: number
          valor_total: number
          whatsapp_opt_in: boolean
          whatsapp_opt_in_em: string | null
          whatsapp_opt_in_origem: string | null
        }
        SetofOptions: {
          from: "*"
          to: "acordos"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      editar_dias_atraso_acordo_proprio: {
        Args: { p_acordo_id: string; p_dias_atraso: number }
        Returns: {
          atualizado_em: string
          boleto_enviado: boolean
          cliente_cpf: string | null
          cliente_nome: string
          cliente_telefone: string | null
          comissao_total: number
          criado_em: string
          data_primeiro_pagamento: string
          dias_atraso: number
          duplicado_verificado: boolean
          empresa: string
          id: string
          instancia_negociacao_id: string | null
          observacoes: string | null
          parcelas: number
          percentual_comissao: number
          status: string
          telefone_confirmado_em: string | null
          telefone_confirmado_por: string | null
          termo_formalizacao_metodo: string | null
          termo_formalizacao_status: string
          termo_formalizado_em: string | null
          termo_formalizado_por: string | null
          termo_meta_contato_id: string | null
          termo_meta_instancia_id: string | null
          ume_renegotiation_id: string | null
          user_id: string
          valor_parcela: number
          valor_total: number
          whatsapp_opt_in: boolean
          whatsapp_opt_in_em: string | null
          whatsapp_opt_in_origem: string | null
        }
        SetofOptions: {
          from: "*"
          to: "acordos"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      editar_parcela_acordo_proprio: {
        Args: {
          p_nova_data_paga?: string
          p_novo_valor?: number
          p_pagamento_id: string
        }
        Returns: Json
      }
      enfileirar_notificacao_admin: {
        Args: {
          p_chave_idempotencia: string
          p_destinatario: string
          p_mensagem: string
          p_tipo: string
        }
        Returns: {
          agendada_para: string
          criada: boolean
          id: string
        }[]
      }
      envio_meta_claim_due_job: {
        Args: { _job_id?: string; _lock_seconds?: number }
        Returns: Json
      }
      envio_meta_job_bump: {
        Args: {
          _enviados_inc: number
          _erros_inc: number
          _job_id: string
          _proximo_em: string
        }
        Returns: undefined
      }
      envio_meta_job_delivery_resumo: {
        Args: { _job_id: string }
        Returns: Json
      }
      envio_meta_job_resultado_calcular: {
        Args: { _job_id: string }
        Returns: {
          acordos_fechados: number
          acordos_valor: number
          calculado_em: string
          contatos_responderam: number
          conversas_abertas: number
          created_at: string
          enviados: number
          falhas: number
          job_id: string
          respostas: number
          taxa_acordo: number
          taxa_resposta: number
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "envio_meta_job_resultado"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      envio_meta_job_resumo: { Args: { _job_id: string }; Returns: Json }
      envio_meta_job_uso_instancias: {
        Args: { p_job_id: string }
        Returns: {
          enviados: number
          instancia_id: string
        }[]
      }
      envio_meta_jobs_delivery_resumo: {
        Args: { _job_ids: string[] }
        Returns: {
          aceito: number
          aguardando: number
          entregue: number
          falhou: number
          job_id: string
          lida: number
        }[]
      }
      estrategia_liberar_reservas: {
        Args: { p_user_id?: string }
        Returns: number
      }
      estrategia_reservar: {
        Args: { p_filtro: Json; p_qtd: number }
        Returns: {
          acordo_quebrado: boolean
          atraso_dias: number
          contrato: string
          cpf: string
          credor: string
          faixa_valor_parcela: string
          localizado: boolean
          nome: string
          parcelas_abertas_qtd: number
          proxima_parcela_num: number
          proxima_parcela_valor: number
          proxima_parcela_vencimento: string
          score: number
          telefone: string
          tipo_credor: string
        }[]
      }
      estrategia_resumo: { Args: Record<PropertyKey, never>; Returns: Json }
      excluir_meta_instancia: { Args: { _id: string }; Returns: Json }
      excluir_parcela_pendente: {
        Args: { p_pagamento_id: string }
        Returns: undefined
      }
      finalizar_notificacao_admin: {
        Args: {
          p_erro?: string
          p_fallback?: boolean
          p_id: string
          p_instancia_id?: string
          p_status: string
        }
        Returns: number
      }
      finish_meta_template_pacing: {
        Args: { p_token: string }
        Returns: undefined
      }
      finish_meta_templates_sync_diario: {
        Args: {
          p_failures?: Json
          p_processed?: number
          p_success: boolean
          p_synced?: number
        }
        Returns: undefined
      }
      finish_tier_250_template_slot: {
        Args: {
          p_detalhe?: string
          p_instancia_id: string
          p_status: string
          p_template_mestre_id: string
        }
        Returns: undefined
      }
      garantir_caixa_cliente_usa: {
        Args: { _user_id: string }
        Returns: string
      }
      get_acordo_status_flags: {
        Args: { p_acordo_ids: string[] }
        Returns: {
          acordo_id: string
          data_vencida_mais_antiga: string
          proxima_vencimento: string
          tem_pago: boolean
          tem_vencida: boolean
        }[]
      }
      get_acordos_compartilhados_admin: {
        Args: { _user_id: string }
        Returns: string
      }
      get_effective_daily_quota: {
        Args: { _instance_id: string }
        Returns: number
      }
      get_meta_whatsapp_active_instances_for_sending: {
        Args: Record<PropertyKey, never>
        Returns: {
          ativo: boolean
          display_phone: string
          estado_pool: string
          id: string
          nome: string
          pausa_automatica_ate: string
          pausa_automatica_motivo: string
          provider: string
          saude_ban_info: Json
          saude_checked_at: string
          saude_name_status: string
          saude_quality: string
          saude_status: string
        }[]
      }
      get_pix_link: {
        Args: { p_id: string }
        Returns: {
          codigo: string
          criado_em: string
        }[]
      }
      get_table_ddl: { Args: { p_table: string }; Returns: string }
      gm_abastecimento_claim: {
        Args: { p_lock_minutes?: number; p_token: string }
        Returns: boolean
      }
      gm_abastecimento_release: { Args: { p_token: string }; Returns: boolean }
      gm_atribuir_leads_diarios: {
        Args: { _limite?: number }
        Returns: {
          adicionados: number
          estoque_restante: number
          total_hoje: number
        }[]
      }
      gm_atualizar_contato_lead: {
        Args: {
          _atribuicao_id: string
          _contatado: boolean
          _resultado?: string
          _retorno_em?: string
        }
        Returns: undefined
      }
      gm_auto_resposta_claim: {
        Args: { p_lock_minutes?: number; p_token: string }
        Returns: boolean
      }
      gm_auto_resposta_ranking: {
        Args: Record<PropertyKey, never>
        Returns: {
          amostra: number
          cidade: string
          confirmados: number
          nicho: string
          score: number
          taxa: number
        }[]
      }
      gm_auto_resposta_release: {
        Args: { p_erro?: string; p_status?: string; p_token: string }
        Returns: undefined
      }
      gm_incrementar_uso: { Args: { qtd?: number }; Returns: number }
      gm_incrementar_uso_chave: {
        Args: { p_chave_id: string; p_qtd?: number }
        Returns: number
      }
      gm_incrementar_uso_provedor: {
        Args: { p_provedor: string; p_qtd?: number }
        Returns: number
      }
      gm_leads_interessados_admin: {
        Args: Record<PropertyKey, never>
        Returns: {
          atribuicao_id: string
          avaliacao: number
          busca_id: string
          categoria: string
          colaborador_id: string
          colaborador_nome: string
          endereco: string
          instagram_seguidores: number
          instagram_site: string
          instagram_url: string
          instagram_username: string
          lead_id: string
          marcado_em: string
          nome: string
          place_id: string
          site: string
          telefone: string
          telefone_internacional: string
          tem_whatsapp: boolean
          total_avaliacoes: number
          whatsapp_verificado_em: string
        }[]
      }
      gm_mes_atual: { Args: Record<PropertyKey, never>; Returns: string }
      gm_meus_leads_prospeccao: {
        Args: Record<PropertyKey, never>
        Returns: {
          atribuicao_id: string
          atribuido_em: string
          avaliacao: number
          categoria: string
          contatado_em: string
          dia: string
          endereco: string
          lead_id: string
          nome: string
          resultado: string
          retorno_em: string
          telefone: string
          telefone_internacional: string
          total_avaliacoes: number
        }[]
      }
      gm_registrar_candidatos_auto_resposta: {
        Args: { p_itens: Json }
        Returns: number
      }
      gm_resumo_prospeccao_admin: {
        Args: Record<PropertyKey, never>
        Returns: {
          colaborador_id: string
          colaborador_nome: string
          contatados: number
          entregues: number
          interessados: number
          nao_responderam: number
          retornos: number
          sem_interesse: number
        }[]
      }
      gm_status_chaves: {
        Args: Record<PropertyKey, never>
        Returns: {
          ativa: boolean
          chave_id: string
          configurada: boolean
          data_reset: string
          em_uso: boolean
          email_conta: string
          indisponivel_mes: string
          limite_bloqueio: number
          limite_maximo: number
          ordem_prioridade: number
          percentual_consumido: number
          pode_buscar: boolean
          sufixo: string
          total_consultas: number
          updated_at: string
        }[]
      }
      gm_status_provedores: {
        Args: Record<PropertyKey, never>
        Returns: {
          ativa: boolean
          configurada: boolean
          data_reset: string
          limite_bloqueio: number
          limite_maximo: number
          percentual_consumido: number
          pode_buscar: boolean
          provedor: string
          total_consultas: number
        }[]
      }
      gm_status_uso: {
        Args: Record<PropertyKey, never>
        Returns: {
          alerta_percentual: number
          data_reset: string
          limite_bloqueio: number
          limite_maximo: number
          mes_referencia: string
          nivel: string
          percentual_consumido: number
          pode_buscar: boolean
          total_consultas: number
        }[]
      }
      has_acordos_compartilhados: {
        Args: { _user_id: string }
        Returns: boolean
      }
      has_any_meta_folder_access: { Args: { _uid: string }; Returns: boolean }
      has_estrategias_access: { Args: { uid: string }; Returns: boolean }
      has_inbox_compartilhado: { Args: { _user_id: string }; Returns: boolean }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      higienizacao_classificar_resposta: {
        Args: { p_texto: string }
        Returns: string[]
      }
      iago_assumir_plantao_padrao: {
        Args: { p_contato_id: string }
        Returns: boolean
      }
      iago_aviso_espera_elegiveis: {
        Args: {
          p_antes_em?: string
          p_antes_id?: string
          p_contato_id?: string
        }
        Returns: {
          arquivado: boolean
          atualizado_em: string
          bsuid: string | null
          cpf: string | null
          cpf_confirmado_cpf: string | null
          cpf_confirmado_em: string | null
          cpf_confirmado_origem: string | null
          credor: string | null
          criado_em: string
          fixado: boolean
          folder_id: string | null
          historico_inicial_importado_em: string | null
          id: string
          instancia_id: string
          nao_lido: number
          nome: string | null
          nome_perfil: string | null
          origem_aquecimento: string | null
          prioridade_pagamento_em: string | null
          qualificacao_auto_em: string | null
          sla_dispensado_em: string | null
          telefone: string | null
          telefone_busca_invertido: string | null
          telefone_visivel: boolean
          tenant_id: string
          ultima_interacao_em: string | null
          ultima_mensagem: string | null
          ultima_mensagem_em: string | null
          ultima_msg_entrada_em: string | null
          ultima_msg_saida_em: string | null
          user_id: string
          wa_jid: string | null
          whatsapp_username: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "meta_whatsapp_contatos"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      iago_aviso_espera_reservar: {
        Args: { p_contato_id: string }
        Returns: string[]
      }
      iago_claim_message: {
        Args: { p_contato_id: string; p_entrada_id: string }
        Returns: boolean
      }
      iago_finish_message: {
        Args: { p_contato_id: string; p_entrada_id: string }
        Returns: undefined
      }
      iago_liberar_boleto_diario: {
        Args: { p_cpf: string }
        Returns: undefined
      }
      iago_reservar_boleto_diario: { Args: { p_cpf: string }; Returns: boolean }
      identificar_credor_por_cpf: { Args: { p_cpf: string }; Returns: string[] }
      importar_contatos_novo_mundo: {
        Args: {
          p_arquivo: string
          p_autorizado: boolean
          p_resumo: Json
          p_rows: Json
          p_simulacao?: boolean
        }
        Returns: Json
      }
      incrementar_meta_contato_nao_lido: {
        Args: { _contato_id: string; _entrada_em: string }
        Returns: number
      }
      incrementar_metrica_acionamento: {
        Args: { p_coluna: string; p_data: string; p_hora: string }
        Returns: {
          acordos_valor: number
          alo: number
          alo_auto: number
          alo_manual: boolean
          atualizado_em: string
          atualizado_por: string | null
          cpc: number
          cpc_auto: number
          cpc_ligacao_auto: number
          cpc_manual: boolean
          cpc_portal_auto: number
          cpc_whatsapp_auto: number
          cpca: number
          cpca_auto: number
          cpca_manual: boolean
          criado_em: string
          data: string
          hora: string
          id: string
          ligacoes_auto: number
          sync_em: string | null
          tentativas: number
          tentativas_auto: number
          tentativas_manual: boolean
          whatsapp: number
          whatsapp_auto: number
          whatsapp_manual: boolean
        }
        SetofOptions: {
          from: "*"
          to: "relatorio_acionamentos"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      is_active_meta_whatsapp_instance: {
        Args: { _instancia_id: string }
        Returns: boolean
      }
      is_admin_user: { Args: { uid: string }; Returns: boolean }
      is_cliente_usa: { Args: { _uid: string }; Returns: boolean }
      is_consultoria_admin: { Args: { _uid: string }; Returns: boolean }
      is_consultoria_aluno: { Args: { _uid: string }; Returns: boolean }
      is_instancia_parceiro: { Args: { _instancia: string }; Returns: boolean }
      is_owner_admin: { Args: { _user_id: string }; Returns: boolean }
      is_parceiro_meta: { Args: { _uid: string }; Returns: boolean }
      is_staff_member: { Args: { _uid: string }; Returns: boolean }
      liberar_envio_diario_telefone: {
        Args: { p_telefone: string }
        Returns: undefined
      }
      liberar_trava_notificacao_admin: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      limpar_pix_links_expirados: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      listar_credores_distintos: {
        Args: Record<PropertyKey, never>
        Returns: {
          credor: string
        }[]
      }
      listar_devedores_por_credor: {
        Args: { p_credor: string }
        Returns: {
          contrato: string
          cpf: string
          credor: string
          data_vencimento: string
          descricao: string
          estagio: string
          id: string
          nome: string
          telefone: string
          tem_acordo: boolean
          valor_atualizado: number
          valor_original: number
        }[]
      }
      listar_funcionarios: {
        Args: Record<PropertyKey, never>
        Returns: {
          nome: string
          user_id: string
        }[]
      }
      listar_meta_contatos_nao_cliente: {
        Args: Record<PropertyKey, never>
        Returns: {
          caixa_id: string
          caixa_nome: string
          contato_nome: string
          instancia_id: string
          marcado_em: string
          marcado_por: string
          marcado_por_nome: string
          telefone: string
          telefone_sufixo: string
        }[]
      }
      listar_sem_whatsapp_verificados: {
        Args: { _sufixos: string[] }
        Returns: {
          telefone_sufixo: string
        }[]
      }
      listar_usuarios_ativos: {
        Args: Record<PropertyKey, never>
        Returns: {
          nome: string
          user_id: string
        }[]
      }
      localizar_conversas_meta_por_telefone: {
        Args: { _telefone: string }
        Returns: {
          bsuid: string
          contato_id: string
          contato_nome: string
          instancia_id: string
          instancia_nome: string
          telefone: string
          ultima_mensagem_em: string
        }[]
      }
      loterias_claim_execucao: { Args: { p_lock: string }; Returns: boolean }
      loterias_contexto_motor: { Args: { p_modalidade: string }; Returns: Json }
      loterias_painel: { Args: { p_modalidade: string }; Returns: Json }
      marcar_meta_contato_nao_cliente: {
        Args: { _contato_id: string }
        Returns: Json
      }
      master_tenant_id: { Args: Record<PropertyKey, never>; Returns: string }
      meta_atendimentos_por_atendente: {
        Args: { p_fim: string; p_inicio: string }
        Returns: {
          atendidas: number
          iniciadas: number
          nome: string
          user_id: string
        }[]
      }
      meta_atrasados_candidatos: {
        Args: {
          p_dia: string
          p_idioma: string
          p_limite?: number
          p_owner: string
          p_template: string
          p_tenant: string
        }
        Returns: Json
      }
      meta_atrasados_contato: {
        Args: {
          p_credor: string
          p_instancia: string
          p_nome: string
          p_telefone: string
          p_user: string
        }
        Returns: string
      }
      meta_atrasados_continuacao: {
        Args: { p_iniciar?: boolean }
        Returns: undefined
      }
      meta_atrasados_fila_coberta: {
        Args: { p_pagamento: string }
        Returns: boolean
      }
      meta_atrasados_lock: {
        Args: { p_config: string; p_token: string }
        Returns: boolean
      }
      meta_atrasados_reservar: {
        Args: {
          p_config: string
          p_dia: string
          p_etapa: number
          p_pagamento: string
          p_vencimento: string
        }
        Returns: string
      }
      meta_atrasados_salvar: {
        Args: {
          p_ativo: boolean
          p_idioma: string
          p_map: Json
          p_max?: number
          p_min?: number
          p_template: string
          p_tenant: string
        }
        Returns: string
      }
      meta_atrasados_scheduler_autorizado: {
        Args: { p_token: string }
        Returns: boolean
      }
      meta_auto_qualificacao_aplicar: {
        Args: {
          p_contato: string
          p_evidencia: string
          p_ids: string[]
          p_lease: string
          p_versao: number
        }
        Returns: boolean
      }
      meta_auto_qualificacao_ativa: {
        Args: { p_contato: string }
        Returns: boolean
      }
      meta_auto_qualificacao_claim: {
        Args: { p_contato: string; p_token: string }
        Returns: Json
      }
      meta_auto_qualificacao_contexto: {
        Args: { p_contato: string; p_lease: string }
        Returns: Json
      }
      meta_auto_qualificacao_disparar: {
        Args: { p_contato: string; p_hops?: number }
        Returns: undefined
      }
      meta_auto_qualificacao_elegivel: {
        Args: { p_contato: string }
        Returns: boolean
      }
      meta_auto_qualificacao_liberar: {
        Args: {
          p_contato: string
          p_erro?: string
          p_hops: number
          p_lease: string
        }
        Returns: undefined
      }
      meta_bm_cotas_owner: {
        Args: { p_bm?: string; p_owner: string }
        Returns: {
          bm_id: string
          enviados_24h: number
          instancias: number
          nome: string
          restantes: number
          tier_diario: number
          tier_ilimitado: boolean
        }[]
      }
      meta_bm_finalizar_cota: {
        Args: { p_estado: string; p_id: string }
        Returns: undefined
      }
      meta_bm_inicializar_resumo: {
        Args: { p_instancia: string }
        Returns: undefined
      }
      meta_bm_reservar_cota: {
        Args: { p_id: string; p_instancia: string }
        Returns: Json
      }
      meta_bm_uso_24h: {
        Args: Record<PropertyKey, never>
        Returns: {
          bm_id: string
          enviados_24h: number
          instancias: number
          nome: string
          restantes: number
          tier_diario: number
          tier_ilimitado: boolean
        }[]
      }
      meta_bm_uso_instancia: { Args: { p_instancia: string }; Returns: number }
      meta_conversa_custo_detalhes: {
        Args: { p_contato_id: string; p_mes?: string }
        Returns: {
          categoria: string
          entregue_em: string
          id: string
          mensagem_id: string
          origem: string
          status: string
          valor_brl: number
        }[]
      }
      meta_conversa_custo_resumo: {
        Args: { p_contato_id: string; p_mes?: string }
        Returns: {
          cobradas: number
          confirmado: boolean
          custo_humano: number
          custo_iago: number
          custo_outros: number
          entregues: number
          gratuitas: number
          valor_brl: number
        }[]
      }
      meta_cores_atendentes_caixa: {
        Args: { _folder: string }
        Returns: {
          cor: string
          etiqueta_id: string
          nome: string
          user_id: string
        }[]
      }
      meta_entradas_por_sufixos: {
        Args: { p_instancias: string[]; p_sufixos: string[] }
        Returns: {
          instancia_id: string
          sufixo: string
        }[]
      }
      meta_envios_resumo: {
        Args: { _ate?: string; _uid?: string }
        Returns: Json
      }
      meta_etiqueta_caixa_criar: {
        Args: { _cor: string; _folder: string; _nome: string }
        Returns: string
      }
      meta_etiqueta_caixa_remover: {
        Args: { _etiqueta: string; _folder: string }
        Returns: undefined
      }
      meta_etiqueta_caixa_salvar: {
        Args: {
          _ativa: boolean
          _cor: string
          _etiqueta: string
          _folder: string
          _nome: string
        }
        Returns: undefined
      }
      meta_etiqueta_rodrigo_travada: {
        Args: { _contato: string }
        Returns: boolean
      }
      meta_etiquetas_da_caixa: {
        Args: { _folder: string }
        Returns: {
          ativa: boolean
          cor: string
          id: string
          nome: string
        }[]
      }
      meta_fila_status_caixa: {
        Args: { _folder?: string }
        Returns: {
          na_fila: boolean
          user_id: string
        }[]
      }
      meta_inbox_caixas_autorizadas: {
        Args: Record<PropertyKey, never>
        Returns: string[]
      }
      meta_inbox_default_can_manage: {
        Args: { _uid: string }
        Returns: boolean
      }
      meta_inbox_faxina_lote: { Args: { limite?: number }; Returns: Json }
      meta_inbox_faxina_pode_limpar: {
        Args: {
          c: Omit<
            Database["public"]["Tables"]["meta_whatsapp_contatos"]["Row"],
            Database["public"]["Tables"]["meta_whatsapp_contatos"]["ComputedFields"]
          >
          referencia: string
        }
        Returns: boolean
      }
      meta_inbox_folder_can_manage: {
        Args: { _folder: string; _uid: string }
        Returns: boolean
      }
      meta_inbox_folder_can_view: {
        Args: { _folder: string; _uid: string }
        Returns: boolean
      }
      meta_inbox_limpar_lote: { Args: { limite?: number }; Returns: Json }
      meta_inbox_nao_cliente_contatos: {
        Args: { _contato_ids: string[] }
        Returns: {
          contato_id: string
        }[]
      }
      meta_inbox_nao_lidas_count: {
        Args: { _instancia_ids: string[] }
        Returns: number
      }
      meta_inbox_phone_search: {
        Args: { p_limit?: number; p_suffix: string }
        Returns: {
          arquivado: boolean
          cpf: string
          credor: string
          fixado: boolean
          folder_id: string
          id: string
          instancia_id: string
          nao_lido: number
          nome: string
          nome_perfil: string
          sla_dispensado_em: string
          telefone: string
          ultima_mensagem: string
          ultima_mensagem_em: string
          ultima_msg_entrada_em: string
        }[]
      }
      meta_inbox_pode_limpar: {
        Args: {
          c: Omit<
            Database["public"]["Tables"]["meta_whatsapp_contatos"]["Row"],
            Database["public"]["Tables"]["meta_whatsapp_contatos"]["ComputedFields"]
          >
          referencia: string
        }
        Returns: boolean
      }
      meta_inbox_pode_limpar_apos: {
        Args: {
          c: Omit<
            Database["public"]["Tables"]["meta_whatsapp_contatos"]["Row"],
            Database["public"]["Tables"]["meta_whatsapp_contatos"]["ComputedFields"]
          >
          p_dias: number
          referencia: string
        }
        Returns: boolean
      }
      meta_inbox_tagged_contacts_page: {
        Args: {
          p_arquivado?: boolean
          p_etiquetas: string[]
          p_filtrar_arquivado?: boolean
          p_filtrar_folder?: boolean
          p_fim?: string
          p_folder?: string
          p_inicio?: string
          p_instancia?: string
          p_limit?: number
          p_offset?: number
        }
        Returns: {
          arquivado: boolean
          cpf: string
          credor: string
          fixado: boolean
          folder_id: string
          id: string
          instancia_id: string
          nao_lido: number
          nome: string
          nome_perfil: string
          sla_dispensado_em: string
          telefone: string
          ultima_mensagem: string
          ultima_mensagem_em: string
          ultima_msg_entrada_em: string
        }[]
      }
      meta_inbox_tagged_qualified_page: {
        Args: {
          p_arquivado?: boolean
          p_etiquetas: string[]
          p_filtrar_arquivado?: boolean
          p_filtrar_folder?: boolean
          p_fim?: string
          p_folder?: string
          p_inicio?: string
          p_instancia?: string
          p_limit?: number
          p_offset?: number
          p_qualificacoes: string[]
        }
        Returns: {
          arquivado: boolean
          cpf: string
          credor: string
          fixado: boolean
          folder_id: string
          id: string
          instancia_id: string
          nao_lido: number
          nome: string
          nome_perfil: string
          sla_dispensado_em: string
          telefone: string
          ultima_mensagem: string
          ultima_mensagem_em: string
          ultima_msg_entrada_em: string
        }[]
      }
      meta_inbox_tagged_search_page:
        | {
            Args: {
              p_apenas_nao_lidas: boolean
              p_arquivado?: boolean
              p_busca: string
              p_etiquetas: string[]
              p_filtrar_arquivado?: boolean
              p_filtrar_folder?: boolean
              p_fim?: string
              p_folder?: string
              p_inicio?: string
              p_instancia?: string
              p_limit?: number
              p_offset?: number
              p_qualificacoes: string[]
            }
            Returns: {
              arquivado: boolean
              cpf: string
              credor: string
              fixado: boolean
              folder_id: string
              id: string
              instancia_id: string
              nao_lido: number
              nome: string
              nome_perfil: string
              sla_dispensado_em: string
              telefone: string
              ultima_mensagem: string
              ultima_mensagem_em: string
              ultima_msg_entrada_em: string
            }[]
          }
        | {
            Args: {
              p_arquivado?: boolean
              p_busca: string
              p_etiquetas: string[]
              p_filtrar_arquivado?: boolean
              p_filtrar_folder?: boolean
              p_fim?: string
              p_folder?: string
              p_inicio?: string
              p_instancia?: string
              p_limit?: number
              p_offset?: number
              p_qualificacoes: string[]
            }
            Returns: {
              arquivado: boolean
              cpf: string
              credor: string
              fixado: boolean
              folder_id: string
              id: string
              instancia_id: string
              nao_lido: number
              nome: string
              nome_perfil: string
              sla_dispensado_em: string
              telefone: string
              ultima_mensagem: string
              ultima_mensagem_em: string
              ultima_msg_entrada_em: string
            }[]
          }
      meta_instance_template_tier: {
        Args: { p_instancia_id: string }
        Returns: number
      }
      meta_mensagens_thread: {
        Args: {
          _instancia: string
          _limit?: number
          _offset?: number
          _suffix: string
        }
        Returns: {
          contatos_payload: Json
          conteudo: string
          conteudo_citado: string
          direcao: string
          id: string
          instancia_id: string
          media_url: string
          status_envio: string
          telefone: string
          template_botoes: Json
          timestamp_msg: string
          tipo_conteudo: string
          transcricao: string
          wa_message_id: string
          wa_message_id_reply: string
        }[]
      }
      meta_metric_bump: {
        Args: { _campo: string; _inc?: number; _instancia_id: string }
        Returns: undefined
      }
      meta_provisionar_atendentes_fila: {
        Args: { _folder?: string }
        Returns: number
      }
      meta_recuperacao_scheduler_autorizado: {
        Args: { p_token: string }
        Returns: boolean
      }
      meta_rodizio_status_caixa: {
        Args: { _folder?: string }
        Returns: {
          ordem: number
          proximo: boolean
          user_id: string
        }[]
      }
      meta_rotina_diaria_autorizada: {
        Args: { p_token: string }
        Returns: boolean
      }
      meta_telefone_canonico: {
        Args: {
          p_incluir_historico?: boolean
          p_instancia: string
          p_telefone: string
        }
        Returns: string
      }
      meta_tier_valor: { Args: { t: string }; Returns: number }
      migrar_instancia_meta_para_uazapi_padrao: {
        Args: { _instancia_meta_id: string; _uazapi_instance_id: string }
        Returns: Json
      }
      nome_cliente_por_cpf: { Args: { p_cpf: string }; Returns: string }
      novo_acordo_dados_sftp: { Args: { p_cpf: string }; Returns: Json }
      obter_teto_ume_equipe: { Args: Record<PropertyKey, never>; Returns: Json }
      owns_whatsapp_instance: { Args: { inst_id: string }; Returns: boolean }
      parceiro_tem_instancia: {
        Args: { _instancia: string; _uid: string }
        Returns: boolean
      }
      percentual_comissao_por_atraso: {
        Args: { p_dias: number }
        Returns: number
      }
      phone_suffix8: { Args: { tel: string }; Returns: string }
      pode_alterar_credor_acordo:
        | { Args: Record<PropertyKey, never>; Returns: boolean }
        | { Args: { p_acordo_id: string }; Returns: boolean }
      pode_gerir_teto_caixa: {
        Args: { _caixa: string; _uid: string }
        Returns: boolean
      }
      pode_google_maps_leads: { Args: { _user_id: string }; Returns: boolean }
      pode_marcar_pago_global: { Args: { _uid: string }; Returns: boolean }
      pode_ver_campanha_meta: { Args: { _job_id: string }; Returns: boolean }
      pode_ver_cliente_parceiro: {
        Args: { _cliente_id: string; _uid: string }
        Returns: boolean
      }
      pode_ver_instancia_meta: {
        Args: { _instancia: string; _uid: string }
        Returns: boolean
      }
      ponto_exigencia_ativa: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      portal_consultar_carteira: {
        Args: { p_cpf: string; p_credor: string }
        Returns: Json
      }
      portal_credor_slug: { Args: { p_value: string }; Returns: string }
      portal_faixas_credor: {
        Args: { _credor: string }
        Returns: {
          desc_avista: number
          desc_parcelado: number
          dias_ate: number
          dias_de: number
        }[]
      }
      portal_odres_adicionar_lote: {
        Args: { p_cpfs: string[]; p_lista: string }
        Returns: number
      }
      portal_odres_cpf_valido: { Args: { p_cpf: string }; Returns: boolean }
      portal_odres_identificado: { Args: { p_cpf: string }; Returns: boolean }
      portal_odres_iniciar: {
        Args: { p_arquivo: string; p_total: number }
        Returns: string
      }
      portal_odres_pode_importar: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      portal_odres_publicar: { Args: { p_lista: string }; Returns: number }
      portal_reservar_consulta: { Args: { p_chave: string }; Returns: boolean }
      preparar_conversa_cadastral: { Args: { p_log: string }; Returns: string }
      preparar_conversa_novo_mundo: { Args: { p_log: string }; Returns: string }
      presenca_ao_vivo: {
        Args: Record<PropertyKey, never>
        Returns: {
          inativo_seg: number
          nome: string
          pagina: string
          status: string
          ultima_interacao: string
          ultimo_ponto: Database["public"]["Enums"]["ponto_tipo"]
          ultimo_ponto_em: string
          user_id: string
        }[]
      }
      publicar_importacao_cobmais_diaria: {
        Args: { p_run_id: string }
        Returns: Json
      }
      ranking_mensal: {
        Args: { p_mes_ano?: string }
        Returns: {
          nome: string
          total_recebido: number
          user_id: string
        }[]
      }
      ranking_mensal_por_credor: {
        Args: { p_mes_ano?: string }
        Returns: {
          nome: string
          novo_mundo_recebido: number
          total_recebido: number
          ume_recebido: number
          user_id: string
        }[]
      }
      ranking_mensal_por_credor_v2: {
        Args: { p_mes_ano?: string }
        Returns: {
          nome: string
          novo_mundo_recebido: number
          odres_cred_recebido: number
          total_recebido: number
          ume_recebido: number
          user_id: string
        }[]
      }
      recuperacao_quebrados_autorizada: {
        Args: { p_token: string }
        Returns: boolean
      }
      registrar_acordo_ume_api: { Args: { p_dados: Json }; Returns: Json }
      registrar_auto_resposta_geral: {
        Args: {
          _cidade?: string
          _confianca: number
          _detectado_em?: string
          _instancia_id: string
          _lead_id?: string
          _log_id?: string
          _mensagem_chave: string
          _motivo: string
          _nicho?: string
          _nome?: string
          _origem: string
          _resposta: string
          _telefone: string
          _telefone_normalizado: string
        }
        Returns: boolean
      }
      registrar_custo_mensagem_meta: {
        Args: {
          p_categoria?: string
          p_entregue_em?: string
          p_foi_gratis?: boolean
          p_pricing_type?: string
          p_status: string
          p_wa_message_id: string
        }
        Returns: undefined
      }
      registrar_meta_aquecimento_auto_resposta: {
        Args: {
          _cidade: string
          _confianca: number
          _detectado_em?: string
          _instancia_id: string
          _lead_id: string
          _log_id: string
          _motivo: string
          _nicho: string
          _nome: string
          _resposta: string
          _telefone: string
          _telefone_normalizado: string
        }
        Returns: undefined
      }
      registrar_sem_whatsapp_verificados: {
        Args: { _telefones: Json }
        Returns: Json
      }
      reivindicar_notificacao_admin: {
        Args: { p_id: string }
        Returns: {
          agendada_para: string
          chave_idempotencia: string | null
          criada_em: string
          destinatario: string
          erro_detalhe: string | null
          fallback: boolean
          id: string
          instancia_envio_id: string | null
          mensagem: string
          processada_em: string | null
          status: string
          tentativas: number
          tipo: string
        }[]
        SetofOptions: {
          from: "*"
          to: "admin_notificacoes_fila"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      reivindicar_proxima_notificacao_admin: {
        Args: Record<PropertyKey, never>
        Returns: {
          agendada_para: string
          chave_idempotencia: string | null
          criada_em: string
          destinatario: string
          erro_detalhe: string | null
          fallback: boolean
          id: string
          instancia_envio_id: string | null
          mensagem: string
          processada_em: string | null
          status: string
          tentativas: number
          tipo: string
        }[]
        SetofOptions: {
          from: "*"
          to: "admin_notificacoes_fila"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      relatorio_quebras_diario: { Args: { p_dia: string }; Returns: Json }
      relatorio_ume_acionamentos: {
        Args: { _data: string }
        Returns: {
          acionamento: string
          agente: string
          assessoria: string
          cpf: string
          data_hora: string
          email: string
          ocorrencia: string
          ordem_ts: string
          origem: string
          telefone: string
        }[]
      }
      relatorio_ume_cobertura: {
        Args: { _data: string }
        Returns: {
          atribuidos: number
          fonte: string
          sem_vinculo: number
          total: number
        }[]
      }
      relatorio_ume_sem_vinculo: {
        Args: { _data: string }
        Returns: {
          fonte: string
          quantidade: number
          telefone: string
        }[]
      }
      release_base_novo_mundo: {
        Args: { p_owner: string; p_token: string }
        Returns: undefined
      }
      reservar_envio_diario_telefone: {
        Args: { p_instancia: string; p_telefone: string; p_template: string }
        Returns: boolean
      }
      reservar_maps_aquecimento_unico: {
        Args: { p_instancia: string; p_sufixo: string }
        Returns: boolean
      }
      reservar_novo_mundo: { Args: { p_instancia: string }; Returns: string }
      reservar_recuperacao_cadastral: {
        Args: { p_instancia: string; p_sufixo: string }
        Returns: string
      }
      reserve_tier_250_template_slot: {
        Args: {
          p_instancia_id: string
          p_origem?: string
          p_template_mestre_id: string
        }
        Returns: string
      }
      resumo_aquecimento_leads_campanhas: {
        Args: Record<PropertyKey, never>
        Returns: {
          dia: string
          enviados: number
          falhas: number
          instancias: number
          tentativas: number
        }[]
      }
      resumo_base_novo_mundo: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      retirar_meta_instancia_pool_manual: {
        Args: { p_instancia_id: string }
        Returns: {
          access_token: string | null
          aquecimento_meta_ativo: boolean
          aquecimento_qualidade_permitido: boolean
          ativo: boolean
          atualizado_em: string
          business_id: string | null
          certificado_limite_diario: number
          chamadas_habilitadas: boolean
          criado_em: string
          data_ativacao_api: string | null
          dias_green_consecutivos: number
          display_phone: string | null
          enviados_hoje: number
          estado_pool: string | null
          excluida_em: string | null
          excluida_por: string | null
          fase_rampup: string | null
          folder_padrao_fixo: boolean
          folder_padrao_id: string | null
          green_contado_dia: string | null
          id: string
          instancia_teste_aquecimento: boolean
          messaging_limit_manual: string | null
          messaging_limit_source: string | null
          messaging_limit_synced_at: string | null
          meta_bm_id: string | null
          meta_name_status: string | null
          meta_perfil_sync_em: string | null
          meta_profile_about: string | null
          meta_profile_pic_url: string | null
          meta_verified_name: string | null
          nome: string
          observacao: string | null
          partner_client_id: string | null
          pausa_automatica_ate: string | null
          pausa_automatica_motivo: string | null
          phone_number_id: string | null
          pool_fora_manual: boolean
          pool_fora_manual_em: string | null
          pool_fora_manual_por: string | null
          provider: string
          qualidade_leitura_erro: string | null
          qualidade_leitura_ok: boolean | null
          qualidade_liberada_em: string | null
          qualidade_liberada_manual: boolean
          quarentena_ate: string | null
          quarentena_motivo: string | null
          rajada_taxa_atual: number
          rajada_ultimo_ajuste_em: string | null
          rate_limit_ate: string | null
          recuperacao_ativa: boolean
          recuperacao_desde: string | null
          recuperacao_msgs_meta_dia: number | null
          recuperacao_proximo_envio_em: string | null
          recuperacao_ultimo_envio_em: string | null
          saude_ban_info: Json | null
          saude_checked_at: string | null
          saude_name_status: string | null
          saude_quality: string | null
          saude_raw: Json | null
          saude_restricoes: Json | null
          saude_status: string | null
          saude_throughput: Json | null
          saude_tier: string | null
          score_saude_cache: number | null
          templates_auto_copiar: boolean
          templates_auto_iniciado_em: string | null
          templates_auto_pausado_ate: string | null
          templates_auto_rejeicoes_seguidas: number
          templates_auto_status: string | null
          templates_resync_pendente: boolean
          tenant_id: string
          teste_aquecimento_ativado_em: string | null
          teste_aquecimento_ultimo_erro: string | null
          teste_aquecimento_validado_em: string | null
          teto_escada: number | null
          throughput_level: string | null
          tier_diario: number
          uazapi_instance_id: string | null
          ultimo_reset: string
          user_id: string
          waba_id: string | null
          webhook_callback_url: string | null
          webhook_perda_suspeita: Json | null
          webhook_reinscrito_em: string | null
          webhook_saude_status: string | null
          webhook_saude_verificado_em: string | null
          webhook_ultimo_erro: string | null
          webhook_verify_token: string | null
        }
        SetofOptions: {
          from: "*"
          to: "meta_whatsapp_instances"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      salvar_link_botao_meta: {
        Args: { _link: string; _template_id: string }
        Returns: {
          template_id: string
        }[]
      }
      scheduler_token_autorizado: {
        Args: { p_token: string }
        Returns: boolean
      }
      sftp_ume_aplicar: { Args: { p_arquivo: string }; Returns: number }
      sftp_ume_auto_autorizada: { Args: { p_token: string }; Returns: boolean }
      sftp_ume_chave_status: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      sftp_ume_pode: { Args: Record<PropertyKey, never>; Returns: boolean }
      sftp_ume_registrar: {
        Args: {
          p_assinatura: string
          p_baixas: Json
          p_data_lote: string
          p_nome: string
          p_origem: string
          p_total_linhas: number
        }
        Returns: string
      }
      sftp_ume_salvar_chave: { Args: { p_chave: string }; Returns: undefined }
      sftp_ume_vincular_existentes: {
        Args: { p_arquivo: string }
        Returns: number
      }
      transferir_iago_para_humano_rodizio: {
        Args: { p_contato_id: string }
        Returns: string
      }
      tresc_limpar_cache_antigo: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      ume_aplicar_resposta_oficial: {
        Args: {
          p_acordo_id: string
          p_admin: string
          p_customer_id: string
          p_quebrar?: boolean
          p_resposta: Json
        }
        Returns: Json
      }
      ume_carteira_finalizar: {
        Args: { p_carteira: string; p_lote: string }
        Returns: number
      }
      ume_carteira_gravar: {
        Args: {
          p_carteira: string
          p_clientes: Json
          p_lote: string
          p_parcelas: Json
        }
        Returns: number
      }
      ume_carteira_gravar_telefones: {
        Args: { p_telefones: Json }
        Returns: number
      }
      ume_equipe_teto: { Args: Record<PropertyKey, never>; Returns: string }
      ume_vencimento_mais_antigo: { Args: { p_cpf: string }; Returns: string }
      user_can_access_tenant: {
        Args: { _tenant: string; _uid: string }
        Returns: boolean
      }
      user_tenants: { Args: { _uid: string }; Returns: string[] }
      usuario_cliente_parceiro: { Args: { _uid: string }; Returns: string }
      usuarios_compartilhar_campanha: {
        Args: { _job_id: string }
        Returns: {
          id: string
          nome: string
        }[]
      }
      vincular_acordo_ume_legado: {
        Args: {
          p_acordo_id: string
          p_confirmar?: boolean
          p_renegociacao_id: string
        }
        Returns: Json
      }
      voltar_meta_instancia_pool_manual: {
        Args: { p_instancia_id: string }
        Returns: {
          access_token: string | null
          aquecimento_meta_ativo: boolean
          aquecimento_qualidade_permitido: boolean
          ativo: boolean
          atualizado_em: string
          business_id: string | null
          certificado_limite_diario: number
          chamadas_habilitadas: boolean
          criado_em: string
          data_ativacao_api: string | null
          dias_green_consecutivos: number
          display_phone: string | null
          enviados_hoje: number
          estado_pool: string | null
          excluida_em: string | null
          excluida_por: string | null
          fase_rampup: string | null
          folder_padrao_fixo: boolean
          folder_padrao_id: string | null
          green_contado_dia: string | null
          id: string
          instancia_teste_aquecimento: boolean
          messaging_limit_manual: string | null
          messaging_limit_source: string | null
          messaging_limit_synced_at: string | null
          meta_bm_id: string | null
          meta_name_status: string | null
          meta_perfil_sync_em: string | null
          meta_profile_about: string | null
          meta_profile_pic_url: string | null
          meta_verified_name: string | null
          nome: string
          observacao: string | null
          partner_client_id: string | null
          pausa_automatica_ate: string | null
          pausa_automatica_motivo: string | null
          phone_number_id: string | null
          pool_fora_manual: boolean
          pool_fora_manual_em: string | null
          pool_fora_manual_por: string | null
          provider: string
          qualidade_leitura_erro: string | null
          qualidade_leitura_ok: boolean | null
          qualidade_liberada_em: string | null
          qualidade_liberada_manual: boolean
          quarentena_ate: string | null
          quarentena_motivo: string | null
          rajada_taxa_atual: number
          rajada_ultimo_ajuste_em: string | null
          rate_limit_ate: string | null
          recuperacao_ativa: boolean
          recuperacao_desde: string | null
          recuperacao_msgs_meta_dia: number | null
          recuperacao_proximo_envio_em: string | null
          recuperacao_ultimo_envio_em: string | null
          saude_ban_info: Json | null
          saude_checked_at: string | null
          saude_name_status: string | null
          saude_quality: string | null
          saude_raw: Json | null
          saude_restricoes: Json | null
          saude_status: string | null
          saude_throughput: Json | null
          saude_tier: string | null
          score_saude_cache: number | null
          templates_auto_copiar: boolean
          templates_auto_iniciado_em: string | null
          templates_auto_pausado_ate: string | null
          templates_auto_rejeicoes_seguidas: number
          templates_auto_status: string | null
          templates_resync_pendente: boolean
          tenant_id: string
          teste_aquecimento_ativado_em: string | null
          teste_aquecimento_ultimo_erro: string | null
          teste_aquecimento_validado_em: string | null
          teto_escada: number | null
          throughput_level: string | null
          tier_diario: number
          uazapi_instance_id: string | null
          ultimo_reset: string
          user_id: string
          waba_id: string | null
          webhook_callback_url: string | null
          webhook_perda_suspeita: Json | null
          webhook_reinscrito_em: string | null
          webhook_saude_status: string | null
          webhook_saude_verificado_em: string | null
          webhook_ultimo_erro: string | null
          webhook_verify_token: string | null
        }
        SetofOptions: {
          from: "*"
          to: "meta_whatsapp_instances"
          isOneToOne: true
          isSetofReturn: false
        }
      }
    }
    Enums: {
      app_role: "funcionario" | "gestor" | "admin"
      consultoria_duvida_status: "pendente" | "respondida"
      consultoria_material_tipo:
        | "pdf"
        | "planilha"
        | "checklist"
        | "video"
        | "link"
      consultoria_status: "nao_iniciado" | "em_andamento" | "concluido"
      personalidade_chip: "rapido" | "equilibrado" | "reflexivo" | "noturno"
      ponto_ajuste_status: "pendente" | "aprovado" | "recusado"
      ponto_tipo: "entrada" | "saida_almoco" | "volta_almoco" | "saida"
      presenca_status: "ativo" | "inativo" | "almoco" | "offline"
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
      app_role: ["funcionario", "gestor", "admin"],
      consultoria_duvida_status: ["pendente", "respondida"],
      consultoria_material_tipo: [
        "pdf",
        "planilha",
        "checklist",
        "video",
        "link",
      ],
      consultoria_status: ["nao_iniciado", "em_andamento", "concluido"],
      personalidade_chip: ["rapido", "equilibrado", "reflexivo", "noturno"],
      ponto_ajuste_status: ["pendente", "aprovado", "recusado"],
      ponto_tipo: ["entrada", "saida_almoco", "volta_almoco", "saida"],
      presenca_status: ["ativo", "inativo", "almoco", "offline"],
    },
  },
} as const
