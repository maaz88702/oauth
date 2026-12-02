const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const User = require('../models/User.model');

const clientID = process.env.OAUTH_CLIENT_ID;
const clientSecret = process.env.OAUTH_CLIENT_SECRET;
const callbackURL =
  (process.env.GOOGLE_CALLBACK_URL || process.env.AUTHORISED_REDIRECT_URIs || '').split(',')[0].trim() ||
  'http://localhost:8080/auth/google/callback';

const isGoogleConfigured = Boolean(clientID && clientSecret);

passport.serializeUser((user, done) => {
  done(null, user.id);
});

passport.deserializeUser(async (id, done) => {
  try {
    const user = await User.findById(id);
    done(null, user);
  } catch (error) {
    done(error, null);
  }
});

if (isGoogleConfigured) {
  passport.use(
    new GoogleStrategy(
      { clientID, clientSecret, callbackURL },
      async (accessToken, refreshToken, profile, done) => {
        try {
          const email = profile.emails?.[0]?.value?.toLowerCase();

          if (!email) {
            return done(new Error('No email from Google'), null);
          }

          let user = await User.findOne({ email });

          if (!user) {
            user = await User.create({
              name: profile.displayName || email.split('@')[0],
              email,
              authProviders: [{ provider: 'google', providerId: profile.id }]
            });
          } else {
            const hasGoogle = (user.authProviders || []).some(
              (provider) => provider.provider === 'google' && provider.providerId === profile.id
            );

            if (!hasGoogle) {
              user.authProviders = user.authProviders || [];
              user.authProviders.push({ provider: 'google', providerId: profile.id });
              await user.save();
            }
          }

          return done(null, user);
        } catch (error) {
          return done(error, null);
        }
      }
    )
  );
}

module.exports = { passport, isGoogleConfigured };
