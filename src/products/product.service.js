import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

export async function getProducts(query) {
  const { page, limit, sortBy, order, fields } = query;

  // Pagination
  const pageNumber = parseInt(page);
  if (page !== undefined && (isNaN(pageNumber) || pageNumber < 1)) {
    const error = new Error('Invalid page number');
    error.status = 400;
    throw error;
  }
  const finalPage = pageNumber || 1;

  const limitNumber = parseInt(limit);
  if (limit !== undefined && (isNaN(limitNumber) || limitNumber < 1)) {
    const error = new Error('Invalid limit number');
    error.status = 400;
    throw error;
  }
  const take = Math.min(limitNumber || 10, 100); // MAX_LIMIT guard
  const skip = (finalPage - 1) * take;

  // Sorting
  const allowedSortFields = ['id', 'name', 'price', 'createdAt'];
  const sortField = allowedSortFields.includes(sortBy) ? sortBy : 'id';
  const sortOrder = order === 'desc' ? 'desc' : 'asc';

  // Field Selection
  const allowedFields = ['id', 'name', 'description', 'price', 'category', 'stock', 'imageUrl', 'isActive', 'createdAt', 'updatedAt'];
  let select = undefined;

  if (fields) {
    const requestedFields = fields.split(',').map(f => f.trim());
    const invalidFields = requestedFields.filter(f => !allowedFields.includes(f));

    if (invalidFields.length > 0) {
      const error = new Error(`Invalid fields requested: ${invalidFields.join(', ')}`);
      error.status = 400;
      throw error;
    }

    select = {};
    requestedFields.forEach(f => {
      select[f] = true;
    });
  }

  const [products, total] = await Promise.all([
    prisma.product.findMany({
      skip,
      take,
      orderBy: { [sortField]: sortOrder },
      ...(select ? { select } : {})
    }),
    prisma.product.count()
  ]);

  return {
    data: products,
    meta: {
      total,
      page: finalPage,
      limit: take,
      totalPages: Math.ceil(total / take)
    }
  };
}

export async function getProductById(id) {
  return prisma.product.findUnique({ where: { id } });
}