import { useEffect, useMemo, useState } from 'react';

import { getAllCatalogAndVariant, addProductAndVariant, deleteVariantBydId } from '../utils/network-data';
import AdminAddProduct from '../components/AdminAddProduct';
import AdminCatalogTable from '../components/AdminCatalogTable';
import AdminVariantTable from '../components/AdminVariantTable';

function generateSku(category, color, size) {
  const catCode = (category || 'PRD').slice(0, 3).toUpperCase();
  const colorCode = (color || 'CLR')
    .replace(/[^a-zA-Z0-9]/g, '')
    .slice(0, 3)
    .toUpperCase() || 'CLR';
  const randomSuffix = String(Math.floor(100 + Math.random() * 900));
  return `CC-${catCode}-${colorCode}-${size}-${randomSuffix}`;
}

function AdminDashboardPage() {
  const [catalog, setCatalog] = useState([]);
  const [activeProductId, setActiveProductId] = useState(null);

  const totalProducts = catalog.length;
  const totalVariants = useMemo(
    () => catalog.reduce((sum, product) => sum + (product.variants?.length || 0), 0),
    [catalog]
  );

  const activeProduct = useMemo(
    () => catalog.find((product) => product.id === activeProductId) || null,
    [catalog, activeProductId]
  );

  useEffect(() => {
    let isCancelled = false;

    const fetchCatalog = async () => {
      try {
        const result = await getAllCatalogAndVariant();
        if (isCancelled) return;

        const catalogData = Array.isArray(result)
          ? result
          : result?.data || result?.catalog || [];

        setCatalog(catalogData);
      } catch (error) {
        if (!isCancelled) {
          console.error('Gagal memuat katalog:', error);
        }
      }
    };

    fetchCatalog();

    return () => {
      isCancelled = true;
    };
  }, []);

  const handleAddProduct = async ({ name, category, color, size, initialStock }) => {
    const newProduct = { name, category };
    const newVariant = { sku: generateSku(category, color, size), color, size, stock: initialStock };

    const result = await addProductAndVariant(newProduct, newVariant);
    const { error, data } = result;

    // Gagal (mis. data ganda 409): pesan & existingCatalogId diteruskan ke form
    if (error) return result;

    const addedProduct = data?.catalog || newProduct;
    const addedVariant = data?.variant || newVariant;

    addedProduct.variants = [addedVariant];

    setCatalog((prev) => [...prev, addedProduct]);
    return result;
  };

  const handleUpdateProduct = (productId, { name, category }) => {
    setCatalog((prev) =>
      prev.map((product) =>
        product.id === productId ? { ...product, name, category } : product
      )
    );
  };

  const handleDeleteProduct = (productId) => {
    setCatalog((prev) => prev.filter((product) => product.id !== productId));
    if (activeProductId === productId) {
      setActiveProductId(null);
    }
  };

  const handleAddVariant = (productId, variantId, { sku, color, size, stock }) => {
    setCatalog((prev) =>
      prev.map((product) => {
        if (product.id !== productId) return product;
        const finalSku = sku || generateSku(product.category, color, size);
        const newVariant = {
          id: variantId,
          sku: finalSku,
          color,
          size,
          stock,
        };
        return {
          ...product,
          variants: [...product.variants, newVariant],
        };
      })
    );
  };

  const handleUpdateVariant = (productId, variantId, { sku, color, size, stock }) => {
    setCatalog((prev) =>
      prev.map((product) => {
        if (product.id !== productId) return product;
        const finalSku = sku || generateSku(product.category, color, size);
        return {
          ...product,
          variants: product.variants.map((variant) =>
            variant.id === variantId
              ? { ...variant, sku: finalSku, color, size, stock }
              : variant
          ),
        };
      })
    );
  };

  const handleDeleteVariant = async (productId, variantId) => {
    const { error } = await deleteVariantBydId(variantId);

    if (error) {
      console.error('Gagal menghapus varian:', error);
      return;
    }
    
    setCatalog((prev) =>
      prev.map((product) => {
        if (product.id !== productId) return product;
        return {
          ...product,
          variants: product.variants.filter((variant) => variant.id !== variantId),
        };
      })
    );
  };

  return (
    <div className="admin-dashboard">
      <AdminAddProduct
        totalProducts={totalProducts}
        totalVariants={totalVariants}
        onAddProduct={handleAddProduct}
        onOpenProduct={setActiveProductId}
      />

      <AdminCatalogTable
        catalog={catalog}
        onOpenVariants={setActiveProductId}
        onDeleteProduct={handleDeleteProduct}
      />

      {activeProduct && (
        <AdminVariantTable
          key={activeProduct.id}
          generateSku={generateSku}
          product={activeProduct}
          onClose={() => setActiveProductId(null)}
          onUpdateProduct={handleUpdateProduct}
          onAddVariant={handleAddVariant}
          onUpdateVariant={handleUpdateVariant}
          onDeleteVariant={handleDeleteVariant}
        />
      )}
    </div>
  );
}

export default AdminDashboardPage;
