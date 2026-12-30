import {
  storefrontRepository,
  type StorefrontContentType,
} from "./storefront.repository.js";

const CONTENT_TYPES: StorefrontContentType[] = [
  "products",
  "categories",
  "pricing",
  "promotions",
  "banners",
  "website_content",
];

export const storefrontService = {
  async getHome(tenantSlug: string) {
    const tenant = await storefrontRepository.findActiveTenant(tenantSlug);

    if (!tenant) {
      return null;
    }

    const [
      products,
      categories,
      pricing,
      promotions,
      banners,
      websiteContent,
      websiteMenus,
    ] = await Promise.all([
      storefrontRepository.findPublishedContent(tenant.id, "products"),
      storefrontRepository.findPublishedContent(tenant.id, "categories"),
      storefrontRepository.findPublishedContent(tenant.id, "pricing"),
      storefrontRepository.findPublishedContent(tenant.id, "promotions"),
      storefrontRepository.findPublishedContent(tenant.id, "banners"),
      storefrontRepository.findPublishedContent(
        tenant.id,
        "website_content"
      ),
      storefrontRepository.findWebsiteMenus(tenant.id),
    ]);

    return {
      tenant: {
        id: tenant.id,
        name: tenant.name,
        slug: tenant.slug,
      },
      products,
      categories,
      pricing,
      promotions,
      banners,
      websiteContent,
      websiteMenus,
    };
  },

  async getContent(
    tenantSlug: string,
    contentType: StorefrontContentType
  ) {
    if (!CONTENT_TYPES.includes(contentType)) {
      throw new Error(`Unsupported storefront content type: ${contentType}`);
    }

    const tenant = await storefrontRepository.findActiveTenant(tenantSlug);

    if (!tenant) {
      return null;
    }

    const records = await storefrontRepository.findPublishedContent(
      tenant.id,
      contentType
    );

    return {
      tenant: {
        id: tenant.id,
        name: tenant.name,
        slug: tenant.slug,
      },
      contentType,
      records,
    };
  },

  async getPage(tenantSlug: string, pageSlug: string) {
    const tenant = await storefrontRepository.findActiveTenant(tenantSlug);

    if (!tenant) {
      return null;
    }

    return storefrontRepository.findPublishedPage(
      tenant.id,
      pageSlug
    );
  },
};