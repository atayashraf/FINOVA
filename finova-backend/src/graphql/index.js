const { ApolloServer } = require('@apollo/server');
const { expressMiddleware } = require('@apollo/server/express4');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { typeDefs } = require('./schema');
const { resolvers } = require('./resolvers');

/**
 * Extract user from JWT token for GraphQL context
 */
const getUser = async (token) => {
  if (!token) return null;
  try {
    const cleanToken = token.replace('Bearer ', '');
    const decoded = jwt.verify(cleanToken, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id);
    return user;
  } catch {
    return null;
  }
};

/**
 * Setup Apollo GraphQL server as Express middleware
 */
const setupGraphQL = async (app) => {
  const server = new ApolloServer({
    typeDefs,
    resolvers,
    introspection: process.env.NODE_ENV === 'development',
    includeStacktraceInErrorResponses: process.env.NODE_ENV === 'development',
  });

  await server.start();

  app.use(
    '/graphql',
    expressMiddleware(server, {
      context: async ({ req }) => {
        const token = req.headers.authorization || '';
        const user = await getUser(token);
        return { user };
      },
    })
  );

  console.log('📊 GraphQL server initialized');
};

module.exports = { setupGraphQL };
