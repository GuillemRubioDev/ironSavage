import {graphql} from '@/platform/vendure/graphql';

export const GetActiveBannersQuery = graphql(`
    query GetActiveBanners {
        activeBanners {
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
            image {
                preview
            }
        }
    }
`);
