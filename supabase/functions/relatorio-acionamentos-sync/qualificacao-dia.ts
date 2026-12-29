export function qualificacaoNoDia(row:{created_at:string;updated_at?:string|null},parceiro:boolean,inicio:string,fim:string):boolean{
 const instante=Date.parse(parceiro?row.created_at:(row.updated_at||row.created_at));
 return instante>=Date.parse(inicio)&&instante<=Date.parse(fim);
}
