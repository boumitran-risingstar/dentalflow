'use client';

import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  collection,
  query,
  where,
  getDocs,
  DocumentData,
} from 'firebase/firestore';
import { useFirestore, WithId } from '@/firebase';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Loader2, SearchX } from 'lucide-react';
import { UserProfile } from '@/lib/types';

export default function SearchResults() {
  const searchParams = useSearchParams();
  const firestore = useFirestore();
  const [results, setResults] = useState<WithId<UserProfile>[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const q = searchParams.get('q');

  useEffect(() => {
    const fetchResults = async () => {
      if (!q || !firestore) {
        setResults([]);
        setIsLoading(false);
        return;
      }
      setIsLoading(true);

      try {
        const usersRef = collection(firestore, 'users');
        const isPhoneNumber = /^\+?[0-9\s-]+$/.test(q);

        let userQuery;

        if (isPhoneNumber) {
          // Search by phone number
          userQuery = query(usersRef, where('phoneNumber', '==', q));
        } else {
          // Search by name (case-insensitive)
          userQuery = query(
            usersRef,
            where('displayName_lowercase', '>=', q.toLowerCase()),
            where('displayName_lowercase', '<=', q.toLowerCase() + '\uf8ff')
          );
        }

        const querySnapshot = await getDocs(userQuery);
        const users: WithId<UserProfile>[] = [];
        querySnapshot.forEach((doc) => {
          users.push({ id: doc.id, ...(doc.data() as UserProfile) });
        });
        setResults(users);
      } catch (error) {
        console.error('Error searching users:', error);
        setResults([]);
      } finally {
        setIsLoading(false);
      }
    };

    fetchResults();
  }, [q, firestore]);

  return (
    <div className="grid gap-6">
      <CardTitle className="text-3xl">Search Results</CardTitle>
      <CardDescription>
        Showing results for: <span className="font-semibold">{q}</span>
      </CardDescription>
      {isLoading ? (
        <div className="flex justify-center items-center h-40">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : results.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {results.map((user) => (
            <Card key={user.id}>
              <CardHeader className="flex flex-row items-center gap-4">
                <Avatar>
                  <AvatarFallback>
                    {user.displayName?.charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <CardTitle>{user.displayName}</CardTitle>
                  <CardDescription>{user.email}</CardDescription>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">{user.phoneNumber}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center text-center h-40 rounded-lg border border-dashed">
            <SearchX className="h-10 w-10 text-muted-foreground mb-2" />
            <p className="text-lg font-semibold">No results found</p>
            <p className="text-sm text-muted-foreground">
              Try a different name or phone number.
            </p>
        </div>
      )}
    </div>
  );
}
