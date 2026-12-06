const AppError = require('../utils/AppError');
const categoryRepo = require('../repositories/categoryRepository');

async function listCategories(options) {
  return categoryRepo.findAllCategories(options);
}

async function getCategoryById(categoryId) {
  const category = await categoryRepo.findCategoryById(categoryId);
  if (!category) {
    throw new AppError('Category not found', 404);
  }
  return category;
}

async function createCategory({ categoryName, slug, description }) {
  const generatedSlug =
    slug ||
    categoryName
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

  const id = await categoryRepo.createCategory({
    categoryName: categoryName.trim(),
    slug: generatedSlug,
    description,
  });
  return categoryRepo.findCategoryById(id);
}

async function updateCategory(categoryId, payload) {
  const affected = await categoryRepo.updateCategory(categoryId, payload);
  if (!affected) {
    throw new AppError('Category not found', 404);
  }
  return categoryRepo.findCategoryById(categoryId);
}

module.exports = {
  listCategories,
  getCategoryById,
  createCategory,
  updateCategory,
};
