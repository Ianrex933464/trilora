#import "TriloraApi.h"
#import "TriloraConfig.h"

@implementation TriloraStore

+ (TriloraStore *)shared {
    static TriloraStore *instance = nil;
    static dispatch_once_t onceToken;
    dispatch_once(&onceToken, ^{
        instance = [[TriloraStore alloc] init];
    });
    return instance;
}

- (id)init {
    self = [super init];
    if (self) {
        _state = [NSDictionary dictionary];
        _currentUserId = @"";
    }
    return self;
}

- (void)applyPayload:(NSDictionary *)payload {
    if (![payload isKindOfClass:[NSDictionary class]]) return;
    id st = [payload objectForKey:@"state"];
    if ([st isKindOfClass:[NSDictionary class]]) self.state = (NSDictionary *)st;
    id user = [payload objectForKey:@"user"];
    NSString *token = TRStr(payload, @"token");
    if (token.length > 0) TRSetToken(token);
    if ([user isKindOfClass:[NSDictionary class]] && [(NSDictionary *)user count] > 0) {
        self.currentUser = (NSDictionary *)user;
        self.currentUserId = TRStr(self.currentUser, @"id");
    } else {
        NSString *uid = TRStr(payload, @"currentUserId");
        if (uid.length > 0) {
            self.currentUserId = uid;
            self.currentUser = [self findUser:uid];
        } else {
            self.currentUser = nil;
            self.currentUserId = @"";
        }
    }
    self.loaded = YES;
}

- (void)clearSession {
    self.currentUser = nil;
    self.currentUserId = @"";
    TRClearSessionDefaults();
}

- (NSArray *)arrayForKey:(NSString *)key {
    id value = [self.state objectForKey:key];
    return [value isKindOfClass:[NSArray class]] ? (NSArray *)value : [NSArray array];
}
- (NSArray *)users { return [self arrayForKey:@"users"]; }
- (NSArray *)media { return [self arrayForKey:@"media"]; }
- (NSArray *)comments { return [self arrayForKey:@"comments"]; }

- (NSDictionary *)findUser:(NSString *)uid {
    if (uid.length == 0) return nil;
    for (id item in [self users]) {
        if ([item isKindOfClass:[NSDictionary class]] && [uid isEqualToString:TRStr((NSDictionary *)item, @"id")]) return (NSDictionary *)item;
    }
    return nil;
}

- (NSDictionary *)findUserByUsername:(NSString *)username {
    if (username.length == 0) return nil;
    for (id item in [self users]) {
        if (![item isKindOfClass:[NSDictionary class]]) continue;
        NSDictionary *u = (NSDictionary *)item;
        if ([username caseInsensitiveCompare:TRStr(u, @"username")] == NSOrderedSame) return u;
    }
    return nil;
}

- (NSDictionary *)findMedia:(NSString *)mid {
    if (mid.length == 0) return nil;
    for (id item in [self media]) {
        if ([item isKindOfClass:[NSDictionary class]] && [mid isEqualToString:TRStr((NSDictionary *)item, @"id")]) return (NSDictionary *)item;
    }
    return nil;
}

- (NSArray *)filterMediaType:(NSString *)type query:(NSString *)query userId:(NSString *)uid {
    NSMutableArray *out = [NSMutableArray array];
    NSString *q = [[query ? query : @"" stringByTrimmingCharactersInSet:[NSCharacterSet whitespaceAndNewlineCharacterSet]] lowercaseString];
    for (id item in [self media]) {
        if (![item isKindOfClass:[NSDictionary class]]) continue;
        NSDictionary *m = (NSDictionary *)item;
        if (uid.length > 0 && ![uid isEqualToString:TRStr(m, @"userId")]) continue;
        if (type.length > 0 && ![@"all" isEqualToString:type] && ![type isEqualToString:TRStr(m, @"type")]) continue;
        if (q.length > 0) {
            NSMutableString *hay = [NSMutableString string];
            [hay appendString:TRString([m objectForKey:@"title"])];
            [hay appendString:@" "];
            [hay appendString:TRString([m objectForKey:@"description"])];
            [hay appendString:@" "];
            NSDictionary *owner = [self findUser:TRStr(m, @"userId")];
            if (owner) {
                [hay appendString:TRStr(owner, @"name")];
                [hay appendString:@" "];
                [hay appendString:TRStr(owner, @"username")];
            }
            for (id tag in TRArr(m, @"tags")) [hay appendFormat:@" %@", TRString(tag)];
            if ([[hay lowercaseString] rangeOfString:q].location == NSNotFound) continue;
        }
        [out addObject:m];
    }
    return out;
}

- (NSArray *)commentsForMedia:(NSString *)mid {
    NSMutableArray *out = [NSMutableArray array];
    if (mid.length == 0) return out;
    for (id item in [self comments]) {
        if ([item isKindOfClass:[NSDictionary class]] && [mid isEqualToString:TRStr((NSDictionary *)item, @"mediaId")]) [out addObject:item];
    }
    return out;
}

- (NSArray *)similarMedia:(NSDictionary *)media limit:(NSInteger)limit {
    if (!media) return [NSArray array];
    NSString *type = TRStr(media, @"type");
    NSString *mid = TRStr(media, @"id");
    NSMutableArray *pool = [NSMutableArray array];
    for (id item in [self media]) {
        if (![item isKindOfClass:[NSDictionary class]]) continue;
        if ([mid isEqualToString:TRStr((NSDictionary *)item, @"id")]) continue;
        [pool addObject:item];
    }
    [pool sortUsingComparator:^NSComparisonResult(id a, id b) {
        NSDictionary *da = (NSDictionary *)a;
        NSDictionary *db = (NSDictionary *)b;
        BOOL at = [type isEqualToString:TRStr(da, @"type")];
        BOOL bt = [type isEqualToString:TRStr(db, @"type")];
        if (at != bt) return at ? NSOrderedAscending : NSOrderedDescending;
        NSInteger av = TRInt(da, @"views");
        NSInteger bv = TRInt(db, @"views");
        if (av == bv) return NSOrderedSame;
        return av > bv ? NSOrderedAscending : NSOrderedDescending;
    }];
    if (limit > 0 && (NSInteger)pool.count > limit) return [pool subarrayWithRange:NSMakeRange(0, (NSUInteger)limit)];
    return pool;
}

- (BOOL)isFollowing:(NSString *)uid {
    if (!self.currentUser || uid.length == 0) return NO;
    for (id item in TRArr(self.currentUser, @"following")) if ([item isKindOfClass:[NSString class]] && [uid isEqualToString:(NSString *)item]) return YES;
    return NO;
}

- (BOOL)isLiked:(NSDictionary *)media {
    if (!media || self.currentUserId.length == 0) return NO;
    for (id item in TRArr(media, @"likes")) {
        if ([item isKindOfClass:[NSString class]] && [self.currentUserId isEqualToString:(NSString *)item]) return YES;
    }
    return NO;
}

- (NSInteger)countUploads:(NSString *)uid {
    NSInteger n = 0;
    for (id item in [self media]) {
        if ([item isKindOfClass:[NSDictionary class]] && [uid isEqualToString:TRStr((NSDictionary *)item, @"userId")]) n++;
    }
    return n;
}

- (NSArray *)friendsOfCurrentUser {
    if (!self.currentUser) return [NSArray array];
    NSMutableArray *friends = [NSMutableArray array];
    for (id fid in TRArr(self.currentUser, @"following")) {
        if (![fid isKindOfClass:[NSString class]]) continue;
        NSDictionary *u = [self findUser:(NSString *)fid];
        if (u && ![self.currentUserId isEqualToString:TRStr(u, @"id")]) [friends addObject:u];
    }
    if (friends.count == 0) {
        for (id item in [self users]) {
            if (![item isKindOfClass:[NSDictionary class]]) continue;
            if (![self.currentUserId isEqualToString:TRStr((NSDictionary *)item, @"id")]) [friends addObject:item];
        }
    }
    return friends;
}

@end

@implementation TriloraApi

+ (TriloraApi *)shared {
    static TriloraApi *instance = nil;
    static dispatch_once_t onceToken;
    dispatch_once(&onceToken, ^{
        instance = [[TriloraApi alloc] init];
    });
    return instance;
}

- (void)request:(NSString *)method path:(NSString *)path body:(NSDictionary *)body token:(NSString *)token completion:(TriloraCompletion)completion {
    TriloraCompletion done = completion ? [completion copy] : ^(id json, NSError *error) {};
    NSString *base = TRServerURL();
    while ([base hasSuffix:@"/"]) base = [base substringToIndex:base.length - 1];
    NSURL *url = [NSURL URLWithString:[base stringByAppendingString:path ? path : @""]];
    if (!url) {
        NSError *e = [NSError errorWithDomain:@"TriloraApi" code:0 userInfo:[NSDictionary dictionaryWithObject:TR(@"Invalid server URL. Check server settings.", @"Adresă de server invalidă. Verifică setările serverului.") forKey:NSLocalizedDescriptionKey]];
        dispatch_async(dispatch_get_main_queue(), ^{ done(nil, e); });
        return;
    }
    NSMutableURLRequest *req = [NSMutableURLRequest requestWithURL:url cachePolicy:NSURLRequestReloadIgnoringLocalCacheData timeoutInterval:20.0];
    [req setHTTPMethod:method];
    [req setValue:@"application/json" forHTTPHeaderField:@"Accept"];
    [req setValue:@"TRILORA-iOS/1.0" forHTTPHeaderField:@"User-Agent"];
    if (token.length > 0) [req setValue:[@"Bearer " stringByAppendingString:token] forHTTPHeaderField:@"Authorization"];
    if (body) {
        NSError *jsonError = nil;
        NSData *payload = [NSJSONSerialization dataWithJSONObject:body options:0 error:&jsonError];
        if (!payload) {
            dispatch_async(dispatch_get_main_queue(), ^{ done(nil, jsonError); });
            return;
        }
        [req setHTTPBody:payload];
        [req setValue:@"application/json; charset=utf-8" forHTTPHeaderField:@"Content-Type"];
    }
    [NSURLConnection sendAsynchronousRequest:req queue:[NSOperationQueue mainQueue] completionHandler:^(NSURLResponse *response, NSData *data, NSError *connectionError) {
        if (connectionError) {
            done(nil, connectionError);
            return;
        }
        NSInteger status = [response isKindOfClass:[NSHTTPURLResponse class]] ? [(NSHTTPURLResponse *)response statusCode] : 0;
        id json = nil;
        if (data.length > 0) {
            NSError *parseError = nil;
            json = [NSJSONSerialization JSONObjectWithData:data options:0 error:&parseError];
            if (!json && parseError && status < 400) {
                done(nil, parseError);
                return;
            }
        }
        if (status >= 400) {
            NSString *message = nil;
            if ([json isKindOfClass:[NSDictionary class]]) {
                id err = [(NSDictionary *)json objectForKey:@"error"];
                if ([err isKindOfClass:[NSDictionary class]]) message = TRStr((NSDictionary *)err, @"message");
                else if ([err isKindOfClass:[NSString class]]) message = (NSString *)err;
            }
            if (message.length == 0) message = [NSString stringWithFormat:@"Server error (%ld)", (long)status];
            NSError *e = [NSError errorWithDomain:@"TriloraApi" code:status userInfo:[NSDictionary dictionaryWithObject:message forKey:NSLocalizedDescriptionKey]];
            done(json, e);
            return;
        }
        done(json, nil);
    }];
}

- (void)get:(NSString *)path completion:(TriloraCompletion)completion {
    [self request:@"GET" path:path body:nil token:TRToken() completion:completion];
}

- (void)post:(NSString *)path body:(NSDictionary *)body completion:(TriloraCompletion)completion {
    [self request:@"POST" path:path body:body token:TRToken() completion:completion];
}

- (void)getPublic:(NSString *)path completion:(TriloraCompletion)completion {
    [self request:@"GET" path:path body:nil token:@"" completion:completion];
}

- (void)postPublic:(NSString *)path body:(NSDictionary *)body completion:(TriloraCompletion)completion {
    [self request:@"POST" path:path body:body token:@"" completion:completion];
}

- (void)postWithToken:(NSString *)token path:(NSString *)path body:(NSDictionary *)body completion:(TriloraCompletion)completion {
    [self request:@"POST" path:path body:body token:token ? token : @"" completion:completion];
}

- (void)releasesWithCompletion:(TriloraCompletion)completion {
    [self getPublic:@"/releases" completion:completion];
}

@end

static NSCache *gImageCache = nil;

@implementation TriloraImageLoader

+ (void)initialize {
    if (self == [TriloraImageLoader class]) {
        gImageCache = [[NSCache alloc] init];
        [gImageCache setTotalCostLimit:10 * 1024 * 1024];
    }
}

+ (void)clearCache {
    [gImageCache removeAllObjects];
}

+ (void)loadURL:(NSString *)url into:(UIImageView *)imageView {
    if (!imageView) return;
    NSString *resolved = TRResolveURL(url);
    NSInteger tag = (NSInteger)[resolved hash];
    imageView.tag = tag;
    if (resolved.length == 0) {
        imageView.image = nil;
        return;
    }
    UIImage *cached = [gImageCache objectForKey:resolved];
    if (cached) {
        imageView.image = cached;
        return;
    }
    imageView.image = nil;
    NSMutableURLRequest *req = [NSMutableURLRequest requestWithURL:[NSURL URLWithString:resolved] cachePolicy:NSURLRequestUseProtocolCachePolicy timeoutInterval:15.0];
    [req setValue:@"TRILORA-iOS/1.0" forHTTPHeaderField:@"User-Agent"];
    NSOperationQueue *queue = [[NSOperationQueue alloc] init];
    [NSURLConnection sendAsynchronousRequest:req queue:queue completionHandler:^(NSURLResponse *response, NSData *data, NSError *error) {
        if (!data || data.length == 0 || error) return;
        UIImage *image = [UIImage imageWithData:data];
        if (!image) return;
        [gImageCache setObject:image forKey:resolved cost:data.length];
        dispatch_async(dispatch_get_main_queue(), ^{
            if (imageView.tag == tag) imageView.image = image;
        });
    }];
}

@end
