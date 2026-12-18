export const ROTA_EXTRATOR_AMARAL = '/pagamentos-sftp?aba=extrator';
export const CARTEIRAS_AMARAL: readonly string[] = ['209701249', '201887125'];

export function ehAcessoSomenteExtratorAmaral(equipeUme: string | null | undefined) {
  return equipeUme === 'amaral';
}

export function validarCarteiraExtrator(carteira: string, somenteAmaral: boolean) {
  if (somenteAmaral && !CARTEIRAS_AMARAL.includes(carteira)) {
    throw new Error('Este arquivo pertence à carteira do administrador. A equipe Amaral pode processar somente UME/Aiva e Odres Cred da própria equipe.');
  }
}
