#import "PTObjC.h"

BOOL PTCatchObjCException(NS_NOESCAPE void (^block)(void), NSError **error) {
    @try {
        block();
        return YES;
    } @catch (NSException *exception) {
        if (error) {
            *error = [NSError errorWithDomain:@"PunkType.ObjCException"
                                         code:1
                                     userInfo:@{
                NSLocalizedDescriptionKey: exception.reason ?: exception.name,
                @"ExceptionName": exception.name,
            }];
        }
        return NO;
    }
}
