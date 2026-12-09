"""Conservative, offline identity classification; never changes suppression or sends messages."""
import re
import unicodedata

def norm(t): return re.sub(r'\s+',' ',''.join(c for c in unicodedata.normalize('NFD',t.lower()) if not unicodedata.combining(c))).strip()
def classify(s):
 t=norm(s)
 if re.search(r'nao sou (obrigad|caloteir|inadimpl|devedor)',t): return None
 if re.search(r'nao conheco',t) and re.search(r'\b(acordo|divida|empresa|odres|ume|loja|boleto)\b',t) and not re.search(r'\b(pessoa|senhor|senhora|cliente|ninguem|esse cara)\b',t): return 'revisar','Contestação — conferir identidade'
 if 'pessoa errada' in t and re.search(r'(mandar.{0,15}boleto|meu e.mail|eu.{0,10}pagar|minha divida)',t): return 'revisar','Contestação — conferir identidade'
 if re.search(r'\b(nao (sou (o|a) (cliente|pessoa|titular)|conheco|me chamo)|numero (errado|equivocado)|pessoa errada|nao e (o|a) (cliente|pessoa)|esse numero nao (e|pertence)|nao pertence a|desconheco (essa|esta|esse|este) (pessoa|cliente)|nao (tem|existe) (ninguem|nenhum cliente) com esse nome)\b',t): return 'confirmado','Não é/não conhece o cliente'
 if re.search(r'\b(sou|trabalho como) vendedor(a)?\b',t) and re.search(r'\b(numero|telefone|cadastr|cliente)\b',t): return 'revisar','Vendedor/loja — conferir vínculo'
 if re.search(r'(casa do celular|loja de celular)',t) and re.search(r'(agradece (o|seu)|bem.vindo|como podemos ajudar|estamos felizes com seu contato)',t): return 'revisar','Resposta comercial de loja'
 if re.search(r'\b(nao sou|engano|desconheco|nao e ele|nao e ela|chip novo|comprei (esse|este) chip)\b',t): return 'revisar','Possível contato errado'
 return None
