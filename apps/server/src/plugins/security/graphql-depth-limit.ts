import {
    ASTNode,
    FragmentDefinitionNode,
    GraphQLError,
    Kind,
    OperationDefinitionNode,
    SelectionSetNode,
    ValidationContext,
} from 'graphql';

/**
 * Regla de validación GraphQL que rechaza las consultas demasiado anidadas.
 *
 * El límite de peticiones (graphql-rate-limit.middleware.ts) solo cuenta mutaciones.
 * Una sola consulta muy anidada (p. ej. producto → colecciones → productos →
 * colecciones…) puede obligar a la base de datos a hacer muchísimo trabajo con una
 * única petición. La tienda nunca pasa de unos 8 niveles; el límite deja margen.
 *
 * Los fragmentos cuentan con la profundidad a la que se usan, y los campos de
 * introspección (`__schema`, `__type`) no cuentan: la introspección ya está
 * desactivada fuera de desarrollo (vendure-config.ts) y en desarrollo la usa el
 * editor.
 */
export function depthLimitRule(maxDepth: number) {
    return (context: ValidationContext) => {
        const fragments = new Map<string, FragmentDefinitionNode>();
        for (const definition of context.getDocument().definitions) {
            if (definition.kind === Kind.FRAGMENT_DEFINITION) {
                fragments.set(definition.name.value, definition);
            }
        }

        function depthOf(selectionSet: SelectionSetNode | undefined, visited: Set<string>): number {
            if (!selectionSet) {
                return 0;
            }
            let max = 0;
            for (const selection of selectionSet.selections) {
                let depth = 0;
                if (selection.kind === Kind.FIELD) {
                    if (selection.name.value.startsWith('__')) {
                        continue;
                    }
                    depth = selection.selectionSet ? 1 + depthOf(selection.selectionSet, visited) : 1;
                } else if (selection.kind === Kind.INLINE_FRAGMENT) {
                    depth = depthOf(selection.selectionSet, visited);
                } else if (selection.kind === Kind.FRAGMENT_SPREAD) {
                    const name = selection.name.value;
                    const fragment = fragments.get(name);
                    // Un fragmento que se incluye a sí mismo ya lo rechaza GraphQL
                    // (NoFragmentCycles); aquí solo se evita el bucle infinito.
                    if (!fragment || visited.has(name)) {
                        continue;
                    }
                    depth = depthOf(fragment.selectionSet, new Set(visited).add(name));
                }
                max = Math.max(max, depth);
            }
            return max;
        }

        return {
            OperationDefinition(node: OperationDefinitionNode) {
                const depth = depthOf(node.selectionSet, new Set());
                if (depth > maxDepth) {
                    context.reportError(
                        new GraphQLError(`La consulta tiene ${depth} niveles de anidación; el máximo es ${maxDepth}.`, {
                            nodes: [node as ASTNode],
                        }),
                    );
                }
            },
        };
    };
}
