import { Document, Page, Text, View, Image, StyleSheet } from '@react-pdf/renderer'

// Ofício em formato institucional genérico ("padrão ALESP" aproximado).
// ATENÇÃO: compare com o modelo oficial do gabinete e ajuste cabeçalho/rodapé/margens aqui.
const s = StyleSheet.create({
  page: { paddingTop: 40, paddingBottom: 60, paddingHorizontal: 60, fontSize: 11, fontFamily: 'Helvetica', lineHeight: 1.5 },
  cab: { alignItems: 'center', marginBottom: 22, borderBottom: '1px solid #1E3A5F', paddingBottom: 10 },
  brasao: { width: 56, height: 56, objectFit: 'contain', marginBottom: 6 },
  casa: { fontSize: 11, fontWeight: 700, color: '#1E3A5F' },
  parl: { fontSize: 10, color: '#3D4A5C' },
  titulo: { fontSize: 13, fontWeight: 700, marginBottom: 2 },
  numero: { fontSize: 10, color: '#3D4A5C', marginBottom: 14 },
  data: { textAlign: 'right', marginBottom: 14 },
  bloco: { marginBottom: 10 },
  assunto: { fontWeight: 700, marginBottom: 12 },
  par: { textAlign: 'justify', marginBottom: 8 },
  assin: { marginTop: 44, alignItems: 'center' },
  assinImg: { width: 120, height: 40, objectFit: 'contain' },
  linha: { borderTop: '1px solid #000', paddingTop: 4, width: 240, textAlign: 'center' },
  rodape: { position: 'absolute', bottom: 28, left: 60, right: 60, fontSize: 8, color: '#5B6B82', textAlign: 'center' },
})

export type OficioPDFProps = {
  tipo: string
  numero: string
  destinatario: string
  assunto: string
  dataFormatada: string
  conteudo?: string | null
  responsavel?: string | null
  mandato?: { nome_gabinete?: string | null; parlamentar?: string | null; cargo?: string | null; brasao_url?: string | null; assinatura_nome?: string | null; assinatura_cargo?: string | null; assinatura_url?: string | null } | null
  comImagens?: boolean
}

export function OficioPDF({ tipo, numero, destinatario, assunto, dataFormatada, conteudo, responsavel, mandato, comImagens = true }: OficioPDFProps) {
  const m = mandato ?? {}
  const paragrafos = (conteudo?.trim()
    ? conteudo.split(/\n{1,}/)
    : [`Vimos, por meio deste ${tipo.toLowerCase()}, tratar do assunto acima referido, solicitando a devida atenção e as providências que se fizerem necessárias.`]
  ).filter((p) => p.trim())
  return (
    <Document title={`${tipo} nº ${numero}`}>
      <Page size="A4" style={s.page}>
        <View style={s.cab}>
          {comImagens && m.brasao_url ? <Image src={m.brasao_url} style={s.brasao} /> : null}
          <Text style={s.casa}>ASSEMBLEIA LEGISLATIVA DO ESTADO DE SÃO PAULO</Text>
          {m.parlamentar ? <Text style={s.parl}>{[m.cargo, m.parlamentar].filter(Boolean).join(' ')}</Text> : null}
          {m.nome_gabinete ? <Text style={s.parl}>{m.nome_gabinete}</Text> : null}
        </View>
        <Text style={s.titulo}>{tipo.toUpperCase()} Nº {numero}</Text>
        <Text style={s.data}>São Paulo, {dataFormatada}.</Text>
        <View style={s.bloco}><Text>Ao(À) Sr(a). {destinatario}</Text></View>
        <Text style={s.assunto}>Assunto: {assunto}</Text>
        {paragrafos.map((p, i) => <Text key={i} style={s.par}>{p}</Text>)}
        <Text style={{ marginTop: 10 }}>Atenciosamente,</Text>
        <View style={s.assin}>
          {comImagens && m.assinatura_url ? <Image src={m.assinatura_url} style={s.assinImg} /> : null}
          <View style={s.linha}>
            <Text>{m.assinatura_nome ?? m.parlamentar ?? 'Parlamentar'}</Text>
            {m.assinatura_cargo ?? m.cargo ? <Text style={{ fontSize: 9 }}>{m.assinatura_cargo ?? m.cargo}</Text> : null}
          </View>
        </View>
        <Text style={s.rodape} fixed>{responsavel ? `Elaborado por: ${responsavel}` : ' '}</Text>
      </Page>
    </Document>
  )
}
