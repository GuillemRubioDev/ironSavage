import { graphql } from '@/gql';

export const adminBannerListDocument = graphql(`
    query AdminBannerList($options: BannerListOptions) {
        adminBanners(options: $options) {
            items {
                id
                titleEs
                position
                enabled
                imageLayout
                design
                image {
                    id
                    preview
                }
            }
            totalItems
        }
    }
`);

export const adminBannerDetailDocument = graphql(`
    query AdminBannerDetail($id: ID!) {
        adminBanner(id: $id) {
            id
            titleEs
            titleEn
            subtitleEs
            subtitleEn
            ctaLabelEs
            ctaLabelEn
            href
            align
            imageLayout
            design
            productId
            stat1Value
            stat1LabelEs
            stat1LabelEn
            stat2Value
            stat2LabelEs
            stat2LabelEn
            stat3Value
            stat3LabelEs
            stat3LabelEn
            position
            enabled
            image {
                id
                preview
            }
        }
    }
`);

export const createBannerDocument = graphql(`
    mutation CreateBanner($input: CreateBannerInput!) {
        createBanner(input: $input) {
            __typename
            ... on Banner {
                id
            }
            ... on BannerError {
                errorCode
                message
            }
        }
    }
`);

export const updateBannerDocument = graphql(`
    mutation UpdateBanner($id: ID!, $input: UpdateBannerInput!) {
        updateBanner(id: $id, input: $input) {
            __typename
            ... on Banner {
                id
            }
            ... on BannerError {
                errorCode
                message
            }
        }
    }
`);

export const deleteBannerDocument = graphql(`
    mutation DeleteBanner($id: ID!) {
        deleteBanner(id: $id)
    }
`);

/** Productos para el selector del diseño «Sabores». */
export const bannerProductOptionsDocument = graphql(`
    query BannerProductOptions {
        products(options: { take: 200, sort: { name: ASC } }) {
            items {
                id
                name
            }
        }
    }
`);
