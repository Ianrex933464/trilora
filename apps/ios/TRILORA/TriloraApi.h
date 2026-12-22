#import <Foundation/Foundation.h>
#import <UIKit/UIKit.h>

typedef void (^TriloraCompletion)(id json, NSError *error);

// In-memory copy of the last TRILORA bootstrap payload.
@interface TriloraStore : NSObject
+ (TriloraStore *)shared;
@property (nonatomic, strong) NSDictionary *state;
@property (nonatomic, strong) NSDictionary *currentUser;
@property (nonatomic, copy) NSString *currentUserId;
@property (nonatomic, assign) BOOL loaded;
- (void)applyPayload:(NSDictionary *)payload;
- (void)clearSession;
- (NSArray *)users;
- (NSArray *)media;
- (NSArray *)comments;
- (NSDictionary *)findUser:(NSString *)uid;
- (NSDictionary *)findUserByUsername:(NSString *)username;
- (NSDictionary *)findMedia:(NSString *)mid;
- (NSArray *)filterMediaType:(NSString *)type query:(NSString *)query userId:(NSString *)uid;
- (NSArray *)commentsForMedia:(NSString *)mid;
- (NSArray *)similarMedia:(NSDictionary *)media limit:(NSInteger)limit;
- (BOOL)isFollowing:(NSString *)uid;
- (BOOL)isLiked:(NSDictionary *)media;
- (NSInteger)countUploads:(NSString *)uid;
- (NSArray *)friendsOfCurrentUser;
@end

// Central TRILORA API client using NSURLConnection (available on iOS 5+).
@interface TriloraApi : NSObject
+ (TriloraApi *)shared;
- (void)get:(NSString *)path completion:(TriloraCompletion)completion;
- (void)post:(NSString *)path body:(NSDictionary *)body completion:(TriloraCompletion)completion;
- (void)getPublic:(NSString *)path completion:(TriloraCompletion)completion;
- (void)postPublic:(NSString *)path body:(NSDictionary *)body completion:(TriloraCompletion)completion;
- (void)postWithToken:(NSString *)token path:(NSString *)path body:(NSDictionary *)body completion:(TriloraCompletion)completion;
- (void)releasesWithCompletion:(TriloraCompletion)completion;
@end

// Small asynchronous image loader with memory cache for iOS 5+.
@interface TriloraImageLoader : NSObject
+ (void)loadURL:(NSString *)url into:(UIImageView *)imageView;
+ (void)clearCache;
@end
