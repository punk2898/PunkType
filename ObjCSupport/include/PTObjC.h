#import <Foundation/Foundation.h>

NS_ASSUME_NONNULL_BEGIN

/// Runs `block`, converting an Objective-C exception into an NSError.
/// Swift cannot catch NSException; AVAudioEngine raises them (e.g. installTap
/// with a format that no longer matches the mic after a device / sample-rate
/// change), which would otherwise abort the whole app.
/// Returns YES on success; NO (with `error` set) if an exception was raised.
BOOL PTCatchObjCException(NS_NOESCAPE void (^block)(void), NSError * _Nullable * _Nullable error);

NS_ASSUME_NONNULL_END
