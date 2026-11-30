import type { Request, Response, NextFunction } from "express";
import { getCurrentUser } from "../../common/utils/get-current-user.js";
import { EmpresasService } from "./empresas.service.js";

const empresasService = new EmpresasService();

export async function findAll(req: Request, res: Response, next: NextFunction) {
  try {
    const { search, ativa } = req.query as { search?: string; ativa?: string };

    const filters = {
      ...(search !== undefined && { search }),
      ...(ativa !== undefined && { ativa: ativa === "true" }),
    };

    const result = await empresasService.findAll(filters, getCurrentUser(req));
    return res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}

export async function findById(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const { id } = req.params as { id: string };
    const result = await empresasService.findById(id);
    return res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}

export async function create(req: Request, res: Response, next: NextFunction) {
  try {
    const actor = req.user!;
    const result = await empresasService.create(req.body, actor);
    return res.status(201).json(result);
  } catch (error) {
    next(error);
  }
}

export async function update(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params as { id: string };
    const actor = req.user!;
    const result = await empresasService.update(id, req.body, actor);
    return res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}

export async function remove(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params as { id: string };
    const actor = req.user!;
    await empresasService.delete(id, actor);
    return res.status(204).send();
  } catch (error) {
    next(error);
  }
}
