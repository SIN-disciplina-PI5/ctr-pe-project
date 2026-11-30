import type { AuthUser } from "../../common/types/auth-user.js";
import { AppError } from "../../common/errors/AppError.js";
import { ErrorCode } from "../../common/errors/error-code.js";

type Actor = AuthUser;

export function canReadEmpresa(actor: Actor) {
  // O service aplica o escopo correspondente depois desta autorização geral.
  return true;
}

export function resolveEmpresaReadScope(actor: Actor): string | undefined {
  if (actor.perfil === "ADMIN" && actor.empresaId === null) {
    return undefined;
  }

  const empresaId = actor.empresaId?.trim();
  if (!empresaId) {
    throw new AppError({
      message: "Usuário sem empresa vinculada.",
      statusCode: 403,
      errorCode: ErrorCode.FORBIDDEN,
    });
  }

  return empresaId;
}

export function canCreateEmpresa(actor: Actor) {
  if (actor.perfil !== "ADMIN") {
    throw new AppError({
      message: "Apenas ADMIN pode criar empresas.",
      statusCode: 403,
      errorCode: ErrorCode.FORBIDDEN,
    });
  }
}

export function canUpdateEmpresa(actor: Actor) {
  if (actor.perfil !== "ADMIN") {
    throw new AppError({
      message: "Apenas ADMIN pode editar empresas.",
      statusCode: 403,
      errorCode: ErrorCode.FORBIDDEN,
    });
  }
}

export function canDeleteEmpresa(actor: Actor) {
  if (actor.perfil !== "ADMIN") {
    throw new AppError({
      message: "Apenas ADMIN pode inativar empresas.",
      statusCode: 403,
      errorCode: ErrorCode.FORBIDDEN,
    });
  }
}
