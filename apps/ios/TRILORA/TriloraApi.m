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

// ---------------------------------------------------------------------------
// Supabase transport helpers (NSURLConnection + NSJSONSerialization, iOS 5+)
// ---------------------------------------------------------------------------

static NSString *TRProjectBase(void) {
    NSString *base = TRServerURL();
    while ([base hasSuffix:@"/"]) base = [base substringToIndex:base.length - 1];
    NSArray *marks = [NSArray arrayWithObjects:@"/rest/v1", @"/auth/v1", @"/api/v1", @"/api/", nil];
    for (NSString *mark in marks) {
        NSRange r = [base rangeOfString:mark];
        if (r.location != NSNotFound && r.location > 0) {
            base = [base substringToIndex:r.location];
            break;
        }
    }
    while ([base hasSuffix:@"/"]) base = [base substringToIndex:base.length - 1];
    return base;
}

static NSError *TRMakeApiError(NSInteger status, id json) {
    NSString *message = @"";
    NSString *code = @"";
    if ([json isKindOfClass:[NSDictionary class]]) {
        NSDictionary *o = (NSDictionary *)json;
        NSArray *mkeys = [NSArray arrayWithObjects:@"msg", @"message", @"error_description", @"error", nil];
        for (NSString *k in mkeys) {
            id v = [o objectForKey:k];
            if ([v isKindOfClass:[NSString class]] && [(NSString *)v length] > 0) { message = (NSString *)v; break; }
        }
        NSArray *ckeys = [NSArray arrayWithObjects:@"error_code", @"code", nil];
        for (NSString *k in ckeys) {
            id v = [o objectForKey:k];
            if ([v isKindOfClass:[NSString class]] && [(NSString *)v length] > 0) { code = (NSString *)v; break; }
        }
    } else if ([json isKindOfClass:[NSString class]]) {
        message = (NSString *)json;
    }
    NSString *low = [message lowercaseString];
    NSInteger outStatus = status;
    if ([low rangeOfString:@"invalid login credentials"].location != NSNotFound) {
        outStatus = 401; message = TR(@"Wrong username or password.", @"Nume de utilizator sau parolă greșită.");
    } else if ([low rangeOfString:@"already been registered"].location != NSNotFound || [low rangeOfString:@"already exists"].location != NSNotFound || [low rangeOfString:@"user already registered"].location != NSNotFound) {
        outStatus = 409; message = TR(@"An account with this email already exists.", @"Există deja un cont cu acest email.");
    } else if ([low rangeOfString:@"database error saving new user"].location != NSNotFound) {
        outStatus = 409; message = TR(@"That username is already taken.", @"Acest nume de utilizator este deja folosit.");
    } else if ([low rangeOfString:@"password should be"].location != NSNotFound) {
        outStatus = 400; message = TR(@"Password must have at least 6 characters.", @"Parola trebuie să aibă cel puțin 6 caractere.");
    } else if (status == 429 || [low rangeOfString:@"rate limit"].location != NSNotFound) {
        outStatus = 429; message = TR(@"Too many attempts. Wait a few minutes and try again.", @"Prea multe încercări. Așteaptă câteva minute și încearcă din nou.");
    } else if ([code isEqualToString:@"42501"] || [low rangeOfString:@"sign in to continue"].location != NSNotFound) {
        outStatus = 401; message = TR(@"Sign in to continue.", @"Intră în cont pentru a continua.");
    }
    if (message.length == 0) message = [NSString stringWithFormat:@"Server error (%ld)", (long)status];
    return [NSError errorWithDomain:@"TriloraApi" code:outStatus userInfo:[NSDictionary dictionaryWithObjectsAndKeys:message, NSLocalizedDescriptionKey, code, @"code", nil]];
}

static NSData *TRDecodeBase64(NSString *input) {
    if (![input isKindOfClass:[NSString class]]) return nil;
    NSRange comma = [input rangeOfString:@","];
    if (comma.location != NSNotFound) input = [input substringFromIndex:comma.location + 1];
    NSMutableData *out = [NSMutableData data];
    const char *chars = [input UTF8String];
    if (!chars) return nil;
    unsigned long buf = 0;
    int bits = 0;
    for (NSUInteger i = 0; chars[i] != '\0'; i++) {
        char c = chars[i];
        int val = -1;
        if (c >= 'A' && c <= 'Z') val = c - 'A';
        else if (c >= 'a' && c <= 'z') val = c - 'a' + 26;
        else if (c >= '0' && c <= '9') val = c - '0' + 52;
        else if (c == '+') val = 62;
        else if (c == '/') val = 63;
        else if (c == '=') break;
        else continue;
        buf = ((buf << 6) | (unsigned long)val) & 0xFFFFFFUL;
        bits += 6;
        if (bits >= 8) {
            bits -= 8;
            unsigned char byte = (unsigned char)((buf >> bits) & 0xff);
            [out appendBytes:&byte length:1];
        }
    }
    return out;
}

static NSString *TRExtensionForMime(NSString *mime) {
    if ([mime isEqualToString:@"image/jpeg"]) return @"jpg";
    if ([mime isEqualToString:@"image/png"]) return @"png";
    if ([mime isEqualToString:@"image/webp"]) return @"webp";
    if ([mime isEqualToString:@"image/gif"]) return @"gif";
    if ([mime isEqualToString:@"audio/mpeg"]) return @"mp3";
    if ([mime isEqualToString:@"audio/mp4"]) return @"m4a";
    if ([mime isEqualToString:@"audio/ogg"]) return @"ogg";
    if ([mime isEqualToString:@"audio/x-wav"] || [mime isEqualToString:@"audio/wav"]) return @"wav";
    if ([mime isEqualToString:@"video/mp4"]) return @"mp4";
    if ([mime isEqualToString:@"video/webm"]) return @"webm";
    return nil;
}

@implementation TriloraApi

+ (TriloraApi *)shared {
    static TriloraApi *instance = nil;
    static dispatch_once_t onceToken;
    dispatch_once(&onceToken, ^{
        instance = [[TriloraApi alloc] init];
    });
    return instance;
}

- (NSError *)errorWithStatus:(NSInteger)status message:(NSString *)message {
    return [NSError errorWithDomain:@"TriloraApi" code:status userInfo:[NSDictionary dictionaryWithObject:message forKey:NSLocalizedDescriptionKey]];
}

- (void)sendMethod:(NSString *)method url:(NSString *)url body:(id)body token:(NSString *)token rawBytes:(NSData *)rawBytes rawType:(NSString *)rawType completion:(TriloraCompletion)completion {
    TriloraCompletion done = completion ? [completion copy] : ^(id json, NSError *error) {};
    NSURL *u = [NSURL URLWithString:url];
    if (!u) {
        done(nil, [self errorWithStatus:0 message:TR(@"Invalid server URL. Check server settings.", @"Adresă de server invalidă. Verifică setările serverului.")]);
        return;
    }
    NSMutableURLRequest *req = [NSMutableURLRequest requestWithURL:u cachePolicy:NSURLRequestReloadIgnoringLocalCacheData timeoutInterval:30.0];
    [req setHTTPMethod:method];
    [req setValue:@"application/json" forHTTPHeaderField:@"Accept"];
    [req setValue:@"TRILORA-iOS/1.0" forHTTPHeaderField:@"User-Agent"];
    [req setValue:TRPublishableKey() forHTTPHeaderField:@"apikey"];
    if (token.length > 0) [req setValue:[@"Bearer " stringByAppendingString:token] forHTTPHeaderField:@"Authorization"];
    if (rawBytes) {
        [req setHTTPBody:rawBytes];
        [req setValue:(rawType.length > 0 ? rawType : @"application/octet-stream") forHTTPHeaderField:@"Content-Type"];
    } else if (body) {
        NSError *jsonError = nil;
        NSData *payload = [NSJSONSerialization dataWithJSONObject:body options:0 error:&jsonError];
        if (!payload) {
            done(nil, jsonError);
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
            json = [NSJSONSerialization JSONObjectWithData:data options:NSJSONReadingAllowFragments error:&parseError];
            if (!json && status < 400) {
                json = [[NSString alloc] initWithData:data encoding:NSUTF8StringEncoding];
            }
        }
        if (status >= 400) {
            done(json, TRMakeApiError(status, json));
            return;
        }
        done(json, nil);
    }];
}

- (void)rpc:(NSString *)fn args:(NSDictionary *)args token:(NSString *)token completion:(TriloraCompletion)completion {
    NSString *url = [NSString stringWithFormat:@"%@/rest/v1/rpc/%@", TRProjectBase(), fn];
    NSDictionary *body = args ? args : [NSDictionary dictionary];
    [self sendMethod:@"POST" url:url body:body token:(token ? token : @"") rawBytes:nil rawType:nil completion:completion];
}

- (void)bootstrapWithToken:(NSString *)token createdId:(NSString *)createdId completion:(TriloraCompletion)completion {
    TriloraCompletion done = completion ? [completion copy] : ^(id json, NSError *error) {};
    [self rpc:@"app_state" args:[NSDictionary dictionary] token:token completion:^(id result, NSError *error) {
        if (error) {
            done(nil, error);
            return;
        }
        NSDictionary *state = [result isKindOfClass:[NSDictionary class]] ? (NSDictionary *)result : [NSDictionary dictionary];
        NSMutableDictionary *payload = [NSMutableDictionary dictionary];
        [payload setObject:state forKey:@"state"];
        [payload setObject:[NSNumber numberWithBool:YES] forKey:@"ok"];
        NSString *uid = TRStr(state, @"currentUserId");
        [payload setObject:(uid ? uid : @"") forKey:@"currentUserId"];
        if (uid.length > 0) {
            id users = [state objectForKey:@"users"];
            if ([users isKindOfClass:[NSArray class]]) {
                for (id item in (NSArray *)users) {
                    if ([item isKindOfClass:[NSDictionary class]] && [uid isEqualToString:TRStr((NSDictionary *)item, @"id")]) {
                        [payload setObject:item forKey:@"user"];
                        break;
                    }
                }
            }
        }
        if (token.length > 0) [payload setObject:token forKey:@"token"];
        if (createdId.length > 0) [payload setObject:createdId forKey:@"createdId"];
        done(payload, nil);
    }];
}

- (void)sessionPayloadFromAuth:(id)json createdId:(NSString *)createdId completion:(TriloraCompletion)completion {
    TriloraCompletion done = completion ? [completion copy] : ^(id json, NSError *error) {};
    NSDictionary *auth = [json isKindOfClass:[NSDictionary class]] ? (NSDictionary *)json : [NSDictionary dictionary];
    NSString *access = TRStr(auth, @"access_token");
    if (access.length == 0) {
        NSDictionary *authUser = [auth objectForKey:@"user"];
        NSArray *identities = [authUser isKindOfClass:[NSDictionary class]] ? TRArr((NSDictionary *)authUser, @"identities") : nil;
        if (identities && [identities count] == 0) {
            done(nil, [self errorWithStatus:409 message:TR(@"An account with this email already exists.", @"Există deja un cont cu acest email.")]);
        } else {
            done(nil, [self errorWithStatus:400 message:TR(@"Check your email to confirm the account, then sign in.", @"Verifică-ți emailul pentru a confirma contul, apoi intră în cont.")]);
        }
        return;
    }
    [self bootstrapWithToken:access createdId:createdId completion:^(id payload, NSError *error) {
        if (error) {
            done(nil, error);
            return;
        }
        NSMutableDictionary *out = [NSMutableDictionary dictionaryWithDictionary:(NSDictionary *)payload];
        NSDictionary *authUser = [auth objectForKey:@"user"];
        NSDictionary *profile = [out objectForKey:@"user"];
        if ([profile isKindOfClass:[NSDictionary class]] && [authUser isKindOfClass:[NSDictionary class]]) {
            NSString *email = TRStr((NSDictionary *)authUser, @"email");
            if (email.length > 0) {
                NSMutableDictionary *m = [NSMutableDictionary dictionaryWithDictionary:profile];
                [m setObject:email forKey:@"email"];
                [out setObject:m forKey:@"user"];
            }
        }
        done(out, nil);
    }];
}

- (void)loginWithBody:(NSDictionary *)body completion:(TriloraCompletion)completion {
    TriloraCompletion done = completion ? [completion copy] : ^(id json, NSError *error) {};
    NSString *identifier = [[TRStr(body, @"identifier") stringByTrimmingCharactersInSet:[NSCharacterSet whitespaceAndNewlineCharacterSet]] lowercaseString];
    NSString *password = TRStr(body, @"password");
    if (identifier.length == 0 || password.length == 0) {
        done(nil, [self errorWithStatus:401 message:TR(@"Wrong username or password.", @"Nume de utilizator sau parolă greșită.")]);
        return;
    }
    void (^tokenRequest)(NSString *) = ^(NSString *email) {
        NSDictionary *auth = [NSDictionary dictionaryWithObjectsAndKeys:email, @"email", password, @"password", nil];
        NSString *url = [NSString stringWithFormat:@"%@/auth/v1/token?grant_type=password", TRProjectBase()];
        [self sendMethod:@"POST" url:url body:auth token:@"" rawBytes:nil rawType:nil completion:^(id json, NSError *error) {
            if (error) {
                if (error.code >= 400 && error.code < 500) done(nil, [self errorWithStatus:401 message:TR(@"Wrong username or password.", @"Nume de utilizator sau parolă greșită.")]);
                else done(nil, error);
                return;
            }
            [self sessionPayloadFromAuth:json createdId:nil completion:done];
        }];
    };
    if ([identifier rangeOfString:@"@"].location != NSNotFound) {
        tokenRequest(identifier);
        return;
    }
    NSDictionary *args = [NSDictionary dictionaryWithObject:identifier forKey:@"p_identifier"];
    [self rpc:@"resolve_login_email" args:args token:@"" completion:^(id result, NSError *error) {
        if (error || ![result isKindOfClass:[NSString class]] || [(NSString *)result length] == 0) {
            done(nil, [self errorWithStatus:401 message:TR(@"Wrong username or password.", @"Nume de utilizator sau parolă greșită.")]);
            return;
        }
        tokenRequest((NSString *)result);
    }];
}

- (void)signupWithBody:(NSDictionary *)body completion:(TriloraCompletion)completion {
    TriloraCompletion done = completion ? [completion copy] : ^(id json, NSError *error) {};
    NSString *username = [[TRStr(body, @"username") stringByTrimmingCharactersInSet:[NSCharacterSet whitespaceAndNewlineCharacterSet]] lowercaseString];
    NSString *name = [TRStr(body, @"name") stringByTrimmingCharactersInSet:[NSCharacterSet whitespaceAndNewlineCharacterSet]];
    if (name.length == 0) name = username;
    NSString *email = [[TRStr(body, @"email") stringByTrimmingCharactersInSet:[NSCharacterSet whitespaceAndNewlineCharacterSet]] lowercaseString];
    NSString *password = TRStr(body, @"password");
    if (username.length < 3 || username.length > 20 || ![username isEqualToString:[username stringByReplacingOccurrencesOfString:@" " withString:@""]]) {
        done(nil, [self errorWithStatus:400 message:TR(@"Use 3-20 letters, numbers or underscores for the username.", @"Folosește 3-20 de litere, cifre sau underscore.")]);
        return;
    }
    NSCharacterSet *allowed = [NSCharacterSet characterSetWithCharactersInString:@"abcdefghijklmnopqrstuvwxyz0123456789_"];
    if ([username rangeOfCharacterFromSet:[allowed invertedSet]].location != NSNotFound) {
        done(nil, [self errorWithStatus:400 message:TR(@"Use 3-20 letters, numbers or underscores for the username.", @"Folosește 3-20 de litere, cifre sau underscore.")]);
        return;
    }
    if ([email rangeOfString:@"@"].location == NSNotFound || [email rangeOfString:@"."].location == NSNotFound) {
        done(nil, [self errorWithStatus:400 message:TR(@"Enter a valid email address.", @"Introdu o adresă de email validă.")]);
        return;
    }
    if (password.length < 6) {
        done(nil, [self errorWithStatus:400 message:TR(@"Password must have at least 6 characters.", @"Parola trebuie să aibă cel puțin 6 caractere.")]);
        return;
    }
    NSString *checkUrl = [NSString stringWithFormat:@"%@/rest/v1/profiles?select=id&username=eq.%@&limit=1", TRProjectBase(), username];
    [self sendMethod:@"GET" url:checkUrl body:nil token:@"" rawBytes:nil rawType:nil completion:^(id json, NSError *error) {
        if (!error && [json isKindOfClass:[NSArray class]] && [(NSArray *)json count] > 0) {
            done(nil, [self errorWithStatus:409 message:TR(@"That username is already taken.", @"Acest nume de utilizator este deja folosit.")]);
            return;
        }
        NSDictionary *data = [NSDictionary dictionaryWithObjectsAndKeys:username, @"username", name, @"name", nil];
        NSDictionary *auth = [NSDictionary dictionaryWithObjectsAndKeys:email, @"email", password, @"password", data, @"data", nil];
        NSString *url = [NSString stringWithFormat:@"%@/auth/v1/signup", TRProjectBase()];
        [self sendMethod:@"POST" url:url body:auth token:@"" rawBytes:nil rawType:nil completion:^(id result, NSError *signupError) {
            if (signupError) { done(nil, signupError); return; }
            [self sessionPayloadFromAuth:result createdId:nil completion:done];
        }];
    }];
}

- (NSDictionary *)releaseEntryFromRow:(NSDictionary *)row {
    NSMutableDictionary *e = [NSMutableDictionary dictionary];
    NSString *platform = TRStr(row, @"platform");
    NSString *download = [row objectForKey:@"download_url"];
    if (![download isKindOfClass:[NSString class]]) download = @"";
    [e setObject:platform forKey:@"platform"];
    [e setObject:TRStr(row, @"name") forKey:@"name"];
    [e setObject:TRStr(row, @"version") forKey:@"version"];
    id fileName = [row objectForKey:@"file_name"];
    [e setObject:([fileName isKindOfClass:[NSString class]] ? fileName : @"") forKey:@"fileName"];
    [e setObject:download forKey:@"url"];
    [e setObject:download forKey:@"downloadUrl"];
    [e setObject:TRStr(row, @"min_os") forKey:@"minOs"];
    id released = [row objectForKey:@"released_at"];
    [e setObject:([released isKindOfClass:[NSString class]] ? released : @"") forKey:@"releasedAt"];
    id size = [row objectForKey:@"size_bytes"];
    [e setObject:[NSNumber numberWithLongLong:([size respondsToSelector:@selector(longLongValue)] ? [size longLongValue] : 0)] forKey:@"sizeBytes"];
    id sha = [row objectForKey:@"sha256"];
    [e setObject:([sha isKindOfClass:[NSString class]] ? sha : @"") forKey:@"sha256"];
    [e setObject:[NSNumber numberWithBool:TRBool(row, @"available")] forKey:@"available"];
    id notes = [row objectForKey:@"notes"];
    id instructions = [row objectForKey:@"instructions"];
    [e setObject:([notes isKindOfClass:[NSArray class]] ? notes : [NSArray array]) forKey:@"notes"];
    [e setObject:([instructions isKindOfClass:[NSArray class]] ? instructions : [NSArray array]) forKey:@"instructions"];
    id source = [row objectForKey:@"source_url"];
    if ([source isKindOfClass:[NSString class]]) [e setObject:source forKey:@"sourceUrl"];
    id reason = [row objectForKey:@"reason"];
    if ([reason isKindOfClass:[NSString class]]) [e setObject:reason forKey:@"reason"];
    [e setObject:@"ro.trilora.mobile" forKey:@"packageId"];
    return e;
}

- (void)fetchReleasesWithCompletion:(TriloraCompletion)completion {
    TriloraCompletion done = completion ? [completion copy] : ^(id json, NSError *error) {};
    NSString *url = [NSString stringWithFormat:@"%@/rest/v1/app_releases?select=*&order=released_at.desc.nullslast", TRProjectBase()];
    [self sendMethod:@"GET" url:url body:nil token:@"" rawBytes:nil rawType:nil completion:^(id json, NSError *error) {
        if (error) { done(nil, error); return; }
        NSArray *rows = [json isKindOfClass:[NSArray class]] ? (NSArray *)json : [NSArray array];
        NSDictionary *android = nil;
        NSDictionary *ios = nil;
        NSMutableDictionary *historyMap = [NSMutableDictionary dictionary];
        NSMutableArray *order = [NSMutableArray array];
        for (id item in rows) {
            if (![item isKindOfClass:[NSDictionary class]]) continue;
            NSDictionary *entry = [self releaseEntryFromRow:(NSDictionary *)item];
            NSString *platform = TRStr(entry, @"platform");
            if ([platform isEqualToString:@"android"] && !android) android = entry;
            if ([platform isEqualToString:@"ios"] && !ios) ios = entry;
            NSString *version = TRStr(entry, @"version");
            NSMutableDictionary *h = [historyMap objectForKey:version];
            if (!h) {
                h = [NSMutableDictionary dictionary];
                [h setObject:version forKey:@"version"];
                [h setObject:TRStr(entry, @"releasedAt") forKey:@"releasedAt"];
                [h setObject:[NSMutableArray array] forKey:@"platforms"];
                [h setObject:[NSMutableArray array] forKey:@"notes"];
                [historyMap setObject:h forKey:version];
                [order addObject:version];
            }
            NSString *label = [platform isEqualToString:@"android"] ? @"Android" : ([platform isEqualToString:@"ios"] ? @"iOS" : platform);
            NSMutableArray *platforms = [h objectForKey:@"platforms"];
            if (![platforms containsObject:label]) [platforms addObject:label];
            NSString *released = TRStr(entry, @"releasedAt");
            if (released.length > 0 && [released compare:TRStr(h, @"releasedAt")] == NSOrderedDescending) [h setObject:released forKey:@"releasedAt"];
            NSMutableArray *notes = [h objectForKey:@"notes"];
            for (id note in TRArr(entry, @"notes")) {
                if ([note isKindOfClass:[NSString class]] && ![(NSArray *)notes containsObject:note]) [notes addObject:note];
            }
        }
        NSMutableArray *history = [NSMutableArray array];
        for (NSString *version in order) [history addObject:[historyMap objectForKey:version]];
        NSMutableDictionary *payload = [NSMutableDictionary dictionary];
        [payload setObject:[NSNumber numberWithBool:YES] forKey:@"ok"];
        [payload setObject:[[NSDate date] description] forKey:@"updatedAt"];
        [payload setObject:(android ? android : [NSNull null]) forKey:@"android"];
        [payload setObject:(ios ? ios : [NSNull null]) forKey:@"ios"];
        [payload setObject:history forKey:@"history"];
        done(payload, nil);
    }];
}

- (void)uploadWithBody:(NSDictionary *)body token:(NSString *)token completion:(TriloraCompletion)completion {
    TriloraCompletion done = completion ? [completion copy] : ^(id json, NSError *error) {};
    if (token.length == 0) {
        done(nil, [self errorWithStatus:401 message:TR(@"Sign in to continue.", @"Intră în cont pentru a continua.")]);
        return;
    }
    NSString *type = TRStr(body, @"type");
    if (type.length == 0) type = @"video";
    NSString *title = TRStr(body, @"title");
    NSString *desc = TRStr(body, @"description");
    NSString *category = TRStr(body, @"category");
    if (category.length == 0) category = @"funny";
    NSString *mime = TRStr(body, @"mimeType");
    if (mime.length == 0) mime = @"image/jpeg";
    NSString *fileName = TRStr(body, @"fileName");
    NSNumber *durationValue = [body objectForKey:@"duration"];
    NSInteger duration = [durationValue respondsToSelector:@selector(integerValue)] ? [durationValue integerValue] : 0;
    NSString *thumb = TRStr(body, @"thumb");
    if (title.length == 0) {
        done(nil, [self errorWithStatus:400 message:TR(@"Title is required.", @"Titlul este obligatoriu.")]);
        return;
    }
    [self rpc:@"app_state" args:[NSDictionary dictionary] token:token completion:^(id stateResult, NSError *stateError) {
        if (stateError) { done(nil, stateError); return; }
        NSDictionary *state = [stateResult isKindOfClass:[NSDictionary class]] ? (NSDictionary *)stateResult : [NSDictionary dictionary];
        NSString *uid = TRStr(state, @"currentUserId");
        if (uid.length == 0) {
            done(nil, [self errorWithStatus:401 message:TR(@"Sign in to continue.", @"Intră în cont pentru a continua.")]);
            return;
        }
        NSData *bytes = TRDecodeBase64(TRStr(body, @"fileBase64"));
        if (!bytes || bytes.length == 0) {
            done(nil, [self errorWithStatus:400 message:TR(@"Choose a photo or file first.", @"Alege mai întâi o fotografie sau un fișier.")]);
            return;
        }
        if (bytes.length > 6 * 1024 * 1024) {
            done(nil, [self errorWithStatus:413 message:TR(@"The file is larger than the 6 MB upload limit.", @"Fișierul depășește limita de 6 MB.")]);
            return;
        }
        NSString *ext = TRExtensionForMime(mime);
        if (ext.length == 0) {
            done(nil, [self errorWithStatus:415 message:TR(@"This file type is not supported.", @"Acest tip de fișier nu este acceptat.")]);
            return;
        }
        NSCharacterSet *safeSet = [NSCharacterSet characterSetWithCharactersInString:@"abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_-"];
        NSString *safe = [[fileName componentsSeparatedByCharactersInSet:[safeSet invertedSet]] componentsJoinedByString:@""];
        if (safe.length > 24) safe = [safe substringToIndex:24];
        if (safe.length == 0) safe = @"file";
        NSString *objectPath = [NSString stringWithFormat:@"%@/%lld-%d-%@.%@", uid, (long long)([[NSDate date] timeIntervalSince1970] * 1000.0), (int)(arc4random() % 1000000), safe, ext];
        NSString *base = TRProjectBase();
        NSString *uploadUrl = [NSString stringWithFormat:@"%@/storage/v1/object/trilora-media/%@", base, objectPath];
        [self sendMethod:@"POST" url:uploadUrl body:nil token:token rawBytes:bytes rawType:mime completion:^(id uploadResult, NSError *uploadError) {
            if (uploadError) { done(nil, uploadError); return; }
            NSString *fileUrl = [NSString stringWithFormat:@"%@/storage/v1/object/public/trilora-media/%@", base, objectPath];
            NSString *useThumb = thumb;
            if (useThumb.length == 0 && [type isEqualToString:@"image"]) useThumb = fileUrl;
            NSDictionary *args = [NSDictionary dictionaryWithObjectsAndKeys:
                type, @"p_type",
                title, @"p_title",
                desc, @"p_description",
                category, @"p_category",
                useThumb, @"p_thumb",
                fileUrl, @"p_file_url",
                mime, @"p_mime_type",
                [NSNumber numberWithInteger:duration], @"p_duration",
                nil];
            [self rpc:@"trilora_register_media" args:args token:token completion:^(id created, NSError *registerError) {
                if (registerError) { done(nil, registerError); return; }
                NSString *createdId = [created isKindOfClass:[NSString class]] ? (NSString *)created : @"";
                [self bootstrapWithToken:token createdId:createdId completion:done];
            }];
        }];
    }];
}

- (void)request:(NSString *)method path:(NSString *)path body:(NSDictionary *)body token:(NSString *)token completion:(TriloraCompletion)completion {
    TriloraCompletion done = completion ? [completion copy] : ^(id json, NSError *error) {};
    NSString *p = path ? path : @"";
    NSRange q = [p rangeOfString:@"?"];
    if (q.location != NSNotFound) p = [p substringToIndex:q.location];
    while (p.length > 1 && [p hasSuffix:@"/"]) p = [p substringToIndex:p.length - 1];
    NSDictionary *input = body ? body : [NSDictionary dictionary];
    NSString *base = TRProjectBase();

    if ([p isEqualToString:@"/auth/login"]) {
        [self loginWithBody:input completion:done];
        return;
    }
    if ([p isEqualToString:@"/auth/register"]) {
        [self signupWithBody:input completion:done];
        return;
    }
    if ([p isEqualToString:@"/auth/demo"]) {
        done(nil, [self errorWithStatus:403 message:TR(@"Demo login is not available. Create an account or sign in.", @"Contul demo nu este disponibil. Creează un cont sau intră în cont.")]);
        return;
    }
    if ([p isEqualToString:@"/auth/logout"]) {
        NSDictionary *ok = [NSDictionary dictionaryWithObject:[NSNumber numberWithBool:YES] forKey:@"ok"];
        if (token.length > 0) {
            NSString *url = [NSString stringWithFormat:@"%@/auth/v1/logout", base];
            [self sendMethod:@"POST" url:url body:[NSDictionary dictionary] token:token rawBytes:nil rawType:nil completion:^(id json, NSError *error) {
                done(ok, nil);
            }];
        } else {
            done(ok, nil);
        }
        return;
    }
    if ([p isEqualToString:@"/bootstrap"]) {
        [self bootstrapWithToken:token createdId:nil completion:done];
        return;
    }
    if ([p isEqualToString:@"/releases"]) {
        [self fetchReleasesWithCompletion:done];
        return;
    }
    if ([p isEqualToString:@"/media"] && [method isEqualToString:@"POST"]) {
        [self uploadWithBody:input token:token completion:done];
        return;
    }

    NSArray *seg = [p componentsSeparatedByString:@"/"];
    if ([method isEqualToString:@"POST"] && seg.count == 4) {
        NSString *head = [seg objectAtIndex:1];
        NSString *ident = [seg objectAtIndex:2];
        NSString *action = [seg objectAtIndex:3];
        if ([head isEqualToString:@"media"] && [action isEqualToString:@"like"]) {
            NSDictionary *args = [NSDictionary dictionaryWithObject:ident forKey:@"p_media_id"];
            [self rpc:@"trilora_toggle_media_like" args:args token:token completion:^(id result, NSError *error) {
                if (error) { done(nil, error); return; }
                [self bootstrapWithToken:token createdId:nil completion:done];
            }];
            return;
        }
        if ([head isEqualToString:@"media"] && [action isEqualToString:@"comments"]) {
            NSDictionary *args = [NSDictionary dictionaryWithObjectsAndKeys:ident, @"p_media_id", TRStr(input, @"text"), @"p_text", nil];
            [self rpc:@"trilora_add_comment" args:args token:token completion:^(id result, NSError *error) {
                if (error) { done(nil, error); return; }
                [self bootstrapWithToken:token createdId:nil completion:done];
            }];
            return;
        }
        if ([head isEqualToString:@"users"] && [action isEqualToString:@"follow"]) {
            NSString *username = [ident stringByReplacingPercentEscapesUsingEncoding:NSUTF8StringEncoding];
            NSDictionary *args = [NSDictionary dictionaryWithObject:(username ? username : ident) forKey:@"p_username"];
            [self rpc:@"trilora_toggle_follow" args:args token:token completion:^(id result, NSError *error) {
                if (error) { done(nil, error); return; }
                [self bootstrapWithToken:token createdId:nil completion:done];
            }];
            return;
        }
    }
    done(nil, [self errorWithStatus:404 message:[NSString stringWithFormat:@"Unknown TRILORA API route: %@ %@", method, p]]);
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
    [self request:@"POST" path:path body:body token:(token ? token : @"") completion:completion];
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
