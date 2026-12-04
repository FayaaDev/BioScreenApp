const { withAppDelegate, withInfoPlist, withPodfile } = require('expo/config-plugins');

const legacyWindow = `#if os(iOS) || os(tvOS)
    window = UIWindow(frame: UIScreen.main.bounds)
    factory.startReactNative(
      withModuleName: "main",
      in: window,
      launchOptions: launchOptions)
#endif`;

const sceneDelegate = `final class BakkerSceneDelegate: UIResponder, UIWindowSceneDelegate {
  var window: UIWindow?

  func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options: UIScene.ConnectionOptions) {
    guard let windowScene = scene as? UIWindowScene,
          let app = UIApplication.shared.delegate as? AppDelegate else { return }

    let window = UIWindow(windowScene: windowScene)
    self.window = window
    app.window = window
    var launchOptions = app.reactLaunchOptions ?? [:]
    if let url = options.urlContexts.first?.url {
      launchOptions[.url] = url
    }
    if let activity = options.userActivities.first {
      launchOptions[.userActivityDictionary] = [
        "UIApplicationLaunchOptionsUserActivityTypeKey": activity.activityType,
        "UIApplicationLaunchOptionsUserActivityKey": activity
      ]
    }
    app.reactNativeFactory?.startReactNative(
      withModuleName: "main",
      in: window,
      launchOptions: launchOptions)
  }

  func scene(_ scene: UIScene, openURLContexts contexts: Set<UIOpenURLContext>) {
    guard let app = UIApplication.shared.delegate as? AppDelegate else { return }
    for context in contexts {
      var options: [UIApplication.OpenURLOptionsKey: Any] = [.openInPlace: context.options.openInPlace]
      options[.sourceApplication] = context.options.sourceApplication
      options[.annotation] = context.options.annotation
      _ = app.application(UIApplication.shared, open: context.url, options: options)
    }
  }

  func scene(_ scene: UIScene, continue activity: NSUserActivity) {
    guard let app = UIApplication.shared.delegate as? AppDelegate else { return }
    _ = app.application(UIApplication.shared, continue: activity, restorationHandler: { _ in })
  }
}`;

module.exports = function withWindowScene(config) {
  config = withPodfile(config, config => {
    const source = config.modResults.contents;
    const hook = '  post_install do |installer|';
    const comment = '    # Keep pod deployment targets within the supported iOS SDK range.';
    if (source.includes(comment)) return config;
    if (!source.includes(hook)) throw new Error('Expo Podfile install hook changed');

    config.modResults.contents = source.replace(hook, `${hook}
${comment}
    minimum_ios = Gem::Version.new(podfile_properties['ios.deploymentTarget'] || '15.1')
    installer.pods_project.targets.each do |target|
      target.build_configurations.each do |settings|
        current = settings.build_settings['IPHONEOS_DEPLOYMENT_TARGET']
        if current && Gem::Version.new(current) < minimum_ios
          settings.build_settings['IPHONEOS_DEPLOYMENT_TARGET'] = minimum_ios.to_s
        end
      end
    end`);
    return config;
  });

  config = withInfoPlist(config, config => {
    config.modResults.UIApplicationSceneManifest = {
      UIApplicationSupportsMultipleScenes: false,
      UISceneConfigurations: {
        UIWindowSceneSessionRoleApplication: [{
          UISceneConfigurationName: 'Default Configuration',
          UISceneDelegateClassName: '$(PRODUCT_MODULE_NAME).BakkerSceneDelegate',
        }],
      },
    };
    return config;
  });

  return withAppDelegate(config, config => {
    const source = config.modResults.contents;
    if (source.includes('final class BakkerSceneDelegate')) return config;
    if (!source.includes(legacyWindow)) throw new Error('Expo AppDelegate window template changed');

    config.modResults.contents = source
      .replace('  var window: UIWindow?', [
        '  var window: UIWindow?',
        '  var reactLaunchOptions: [UIApplication.LaunchOptionsKey: Any]?',
      ].join('\n'))
      .replace(legacyWindow, '    reactLaunchOptions = launchOptions')
      .concat(`\n${sceneDelegate}\n`);
    return config;
  });
};
