import 'server-only';
import { cache } from 'react';

const graphqlUrl = process.env.NEXT_PUBLIC_CMS_BASE_URL || 'https://cms.lunarwolf.ai/graphql';
const mediaOrigin = process.env.NEXT_PUBLIC_CMS_IMAGE_URL || new URL(graphqlUrl).origin;
const pageSize = 7;

const postFields = `
  id
  attributes {
    title
    slug
    shortDescription
    publishedAt
    coverImage { data { attributes { url } } }
  }
`;

const indexQuery = `
  query LearningHubIndex($pagination: PaginationArg, $filters: BlogsFiltersInput, $sort: [String]) {
    blog(pagination: $pagination, filters: $filters, sort: $sort) {
      data { ${postFields} }
      meta { pagination { pageCount } }
    }
    blogCategories {
      data { id attributes { name slug } }
    }
  }
`;

const articleQuery = `
  query LearningHubArticle(
    $article: BlogsFiltersInput
    $related: BlogsFiltersInput
    $pagination: PaginationArg
    $sort: [String]
  ) {
    article: blog(filters: $article) {
      data {
        id
        attributes {
          title
          slug
          shortDescription
          publishedAt
          coverImage { data { attributes { url } } }
          blogDetails
        }
      }
    }
    related: blog(filters: $related, pagination: $pagination, sort: $sort) {
      data { ${postFields} }
    }
  }
`;

async function request(query, variables) {
  const response = await fetch(graphqlUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, variables }),
    cache: 'no-store',
    signal: AbortSignal.timeout(8000),
  });

  if (!response.ok) throw new Error(`Learning Hub CMS returned HTTP ${response.status}`);
  const { data, errors } = await response.json();
  if (!data || errors?.length) throw new Error('Learning Hub CMS returned an invalid response');

  return data;
}

function getCoverUrl(path) {
  if (path) {
    try {
      const url = new URL(path, mediaOrigin);
      if (url.protocol === 'https:' || url.protocol === 'http:') return url.href;
    } catch {
      // Use the original fallback image for malformed CMS media URLs.
    }
  }

  return '/assets/images/blog1.png';
}

function toPost({ id, attributes }) {
  return {
    id,
    title: attributes.title,
    slug: attributes.slug,
    description: attributes.shortDescription,
    publishedAt: attributes.publishedAt,
    image: getCoverUrl(attributes.coverImage?.data?.attributes?.url),
    markdown: attributes.blogDetails,
  };
}

export async function getLearningHubPosts(page, category) {
  const data = await request(indexQuery, {
    pagination: { page, pageSize },
    filters: category ? { blog_categories: { slug: { containsi: category } } } : undefined,
    sort: ['createdAt:desc'],
  });

  return {
    posts: data.blog.data.map(toPost),
    pageCount: data.blog.meta.pagination.pageCount,
    categories: data.blogCategories.data.map(({ id, attributes }) => ({ id, ...attributes })),
  };
}

export const getLearningHubArticle = cache(async (slug) => {
  const data = await request(articleQuery, {
    article: { slug: { eq: slug } },
    related: { slug: { ne: slug } },
    pagination: { page: 1, pageSize: 5 },
    sort: ['createdAt:desc'],
  });

  return {
    post: data.article.data.length ? toPost(data.article.data[0]) : null,
    related: data.related.data.map(toPost),
  };
});
